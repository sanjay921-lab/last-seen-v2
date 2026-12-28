import {TextAssets,type TextFetcher} from './asset-cache.ts'
import {cellSpecs,connectors,distanceTo,spatialIndex,type CellSpec,type Connector} from './cell-map.ts'
import type {Point} from './layout.ts'
import {WALK,SPRINT} from '../player/motion.ts'

export type LaneKit={trim:string,wood:string,plaster:string,foliage:string}
export type Manifest={id:string,version:1,facades:number[],requires:string[],collision:string[],assets:string[]}
export type CellContent={
  steps:Iterator<void|Promise<void>,void>
  ready:(deadline:number)=>boolean
  active:(enabled:boolean)=>void
  drawn:()=>boolean
  dispose:()=>void
}
type Stage='requested'|'downloaded'|'parsed'|'instantiated'|'gpu-ready'|'active'|'retained'|'unloaded'
type Event={id:string,stage:Stage|'cross'|'drawn'|'cancelled'|'failed',ms:number,detail?:string,elapsed?:number}
type Entry={
  spec:CellSpec, stage:Stage, started:number, retryAt:number, rank:number,
  leases:(()=>void)[], content?:CellContent, building:boolean, cancelled:boolean,
  drawn:boolean, activatedAt?:number
}
type View={point:Point,velocity:Point,look:Point,airborne:boolean}
type Options={
  specs?:readonly CellSpec[],connectors?:readonly Connector[],fetcher?:TextFetcher,
  now?:()=>number,buildMs?:number,latencySeconds?:number
}
type Factory=(spec:CellSpec,manifest:Manifest,kit?:LaneKit)=>CellContent
const kitUrls={lane:'/world/assets/lane-kit.json?v=1',sector17:'/world/assets/sector17-palette.json?v=1'}
const reserveMetres=8
export const initialLatencySeconds=.85

export function preloadDistance(speed:number,latencySeconds:number){
  return Math.max(WALK,Math.min(SPRINT,speed))*latencySeconds+reserveMetres
}

function parseManifest(raw:string,spec:CellSpec):Manifest{
  const m=JSON.parse(raw)
  if(m.id!==spec.id||m.version!==1||!Array.isArray(m.facades)||
    !m.facades.every((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=10)||
    new Set(m.facades).size!==m.facades.length||!Array.isArray(m.requires)||
    !m.requires.every((key:unknown)=>key==='gouache'||key==='windows'))throw new Error('Invalid manifest '+spec.id)
  const assets=m.assets??[],collision=m.collision??[]
  if(!Array.isArray(assets)||!Array.isArray(collision)||
    (spec.kind==='frontage'
      ?assets.length!==0
      :assets.length!==1||assets[0]!==kitUrls[spec.kind]||m.facades.length!==0)||
    (spec.kind==='lane'
      ?collision.length!==1||collision[0]!==spec.id
      :collision.length!==0))throw new Error('Invalid cell resources '+spec.id)
  return {...m,assets,collision}
}

function parseKit(raw:string):LaneKit{
  const kit=JSON.parse(raw)
  for(const key of ['trim','wood','plaster','foliage']){
    if(typeof kit[key]!=='string'||!/^[a-f\d]{6}$/i.test(kit[key]))throw new Error('Invalid cell material recipe')
  }
  return kit
}

const pendingStages=new Set<Stage>(['requested','downloaded','parsed','instantiated','gpu-ready'])
const keepDistance=(spec:CellSpec,lead:number)=>Math.max(spec.kind==='frontage'?40:24,lead+10)
function recordSample(samples:number[],value:number){
  if(samples.length>=240)samples.shift()
  samples.push(value)
}
function percentiles(values:readonly number[]){
  if(!values.length)return {n:0,p50:0,p95:0,p99:0,max:0}
  const sorted=[...values].sort((a,b)=>a-b)
  const at=(q:number)=>+sorted[Math.ceil(sorted.length*q)-1].toFixed(3)
  return {n:values.length,p50:at(.50),p95:at(.95),p99:at(.99),max:at(1)}
}

export class WorldStream{
  private readonly index
  private readonly entries=new Map<string,Entry>()
  private readonly factory:Factory
  private readonly now:()=>number
  private readonly buildMs:number
  private readonly startingLatency:number
  private readonly trace:Event[]=[]
  private readonly activationMs:number[]=[]
  private readonly buildTimes:number[]=[]
  private readonly disposalTimes:number[]=[]
  readonly downloads:TextAssets
  private inFlight=0
  private totalCrossings=0
  private totalDisposals=0
  private totalCancels=0
  private totalFailed=0
  private previousCell?:string
  private lead=preloadDistance(SPRINT,initialLatencySeconds)
  private latencyBudget=initialLatencySeconds
  private pinned=new Set<string>()

  constructor(factory:Factory,options:Options={}){
    this.factory=factory
    this.now=options.now??(()=>performance.now())
    this.buildMs=options.buildMs??2
    this.startingLatency=options.latencySeconds??initialLatencySeconds
    this.index=spatialIndex(options.specs??cellSpecs,options.connectors??connectors)
    this.downloads=new TextAssets(options.fetcher)
  }

  at(p:Point){return this.index.at(p)}
  get active(){return this.ids('active')}
  get retained(){return this.ids('retained')}
  get requested(){return [...this.entries.values()].filter(e=>pendingStages.has(e.stage)).map(e=>e.spec.id)}
  private ids(stage:Stage){return [...this.entries.values()].filter(e=>e.stage===stage).map(e=>e.spec.id)}
  get bytes(){return this.downloads.bytes}
  startReady(id:string){
    const entry=this.entries.get(id)
    return entry?.stage==='active'||(entry?.retryAt??0)>0
  }
  snapshot(){
    const d=this.downloads
    return {at:this.previousCell,active:this.active,retained:this.retained,requested:this.requested,
      pinned:[...this.pinned],crossings:this.totalCrossings,disposals:this.totalDisposals,cancels:this.totalCancels,failed:this.totalFailed,
      lead:+this.lead.toFixed(2),latencyBudget:this.latencyBudget,
      assetCache:{entries:d.size,bytes:d.bytes,referenced:d.referenced,inFlight:d.inFlight,downloads:d.started,hits:d.hits,aborted:d.aborted,failed:d.failed,received:d.received},
      activation:percentiles(this.activationMs),build:percentiles(this.buildTimes),disposal:percentiles(this.disposalTimes),
      events:this.trace.slice()}
  }

  update({point,velocity,look,airborne}:View){
    const now=this.now(),speed=Math.hypot(velocity.x,velocity.z)
    this.lead=preloadDistance(speed,this.latencyBudget)
    const limit=Math.max(this.lead,10)
    const next={x:point.x+velocity.x*this.latencyBudget,z:point.z+velocity.z*this.latencyBudget}
    const glimpse={x:point.x+look.x*14,z:point.z+look.z*14}
    const target={x:point.x+velocity.x*.65,z:point.z+velocity.z*.65}
    const here=this.index.at(point)
    const landing=airborne?this.index.at(target):undefined
    this.pinned=new Set([here,landing].flatMap(spec=>spec?[spec.id]:[]))
    const near=this.index.near(point,Math.max(38,limit+14))
    for(const spec of this.index.near(next,limit))near.add(spec)
    if(landing)near.add(landing)
    const neighbours=new Set(here?this.index.neighbours(here.id):[])
    const wanted=new Map<string,{spec:CellSpec,rank:number}>()

    for(const spec of near){
      const dist=distanceTo(spec.bounds,point),ahead=distanceTo(spec.bounds,next)
      const visible=distanceTo(spec.bounds,glimpse)<=Math.max(8,limit*.75)
        &&dist<=(spec.kind==='frontage'?30:20)
      const min=spec.kind==='frontage'?Math.max(20,limit):limit
      if(!this.pinned.has(spec.id)&&dist>min&&ahead>limit&&!visible)continue
      const rank=spec===here?-100:spec===landing?-90:Math.min(dist,ahead+2)-(visible?4:0)-(neighbours.has(spec.id)?2:0)
      wanted.set(spec.id,{spec,rank})
    }

    if(here?.id!==this.previousCell){
      if(this.previousCell&&here){
        this.totalCrossings++
        const entry=this.entries.get(here.id)
        this.log(here.id,'cross',this.previousCell+' → '+here.id+' / '+(entry?.stage??'unloaded'),
          entry?.activatedAt===undefined?undefined:now-entry.activatedAt)
      }
      this.previousCell=here?.id
    }
    for(const [id,entry] of this.entries){
      const request=wanted.get(id)
      if(request){
        entry.rank=request.rank
        if(entry.stage==='retained')this.activate(entry)
        continue
      }
      if(distanceTo(entry.spec.bounds,point)>keepDistance(entry.spec,limit)){
        this.unload(entry,pendingStages.has(entry.stage))
        this.entries.delete(id)
      }else if(entry.stage==='active'){
        entry.content!.active(false)
        this.mark(entry,'retained')
      }
    }
    for(const {spec,rank} of [...wanted.values()].sort((a,b)=>a.rank-b.rank)){
      if(this.inFlight>=2)break
      const existing=this.entries.get(spec.id)
      if(existing&&(existing.stage!=='unloaded'||now<existing.retryAt))continue
      this.request(spec,rank)
    }
    this.build(wanted)
  }

  presented(){
    for(const entry of this.entries.values()){
      if(entry.stage!=='active'||entry.drawn||!entry.content?.drawn())continue
      entry.drawn=true
      this.log(entry.spec.id,'drawn',undefined,this.now()-entry.started)
    }
  }

  private request(spec:CellSpec,rank:number){
    const entry:Entry={spec,rank,stage:'requested',started:this.now(),retryAt:0,building:false,cancelled:false,drawn:false,leases:[]}
    this.entries.set(spec.id,entry)
    this.mark(entry,'requested')
    this.inFlight++
    this.load(entry).catch(error=>{
      if(!entry.cancelled)this.fail(entry,error)
    }).finally(()=>{this.inFlight--})
  }
  private async load(entry:Entry){
    const manifest=this.downloads.acquire('/world/cells/'+entry.spec.id+'.json?v=2')
    entry.leases.push(manifest.release)
    const raw=await manifest.promise
    if(entry.cancelled)return
    const data=parseManifest(raw,entry.spec)
    manifest.release()
    const recipe=data.assets[0]?this.downloads.acquire(data.assets[0]):undefined
    if(recipe)entry.leases.push(recipe.release)
    const recipeText=await recipe?.promise
    if(entry.cancelled)return
    this.mark(entry,'downloaded')
    const kit=recipeText===undefined?undefined:parseKit(recipeText)
    this.mark(entry,'parsed')
    // Creating even the first Babylon root must go through the frame budget.
    this.prepared.set(entry,{data,kit})
  }
  private readonly prepared=new Map<Entry,{data:Manifest,kit?:LaneKit}>()

  private build(wanted:Map<string,unknown>){
    const start=this.now()
    const deadline=start+this.buildMs
    let worked=false
    const work=[...this.entries.values()].filter(e=>!e.building&&wanted.has(e.spec.id)&&
      (e.stage==='parsed'||e.stage==='instantiated')).sort((a,b)=>a.rank-b.rank)
    for(const entry of work){
      if(worked&&this.now()>=deadline)break
      worked=true
      try{
        if(!entry.content){
          const prepared=this.prepared.get(entry)!
          entry.content=this.factory(entry.spec,prepared.data,prepared.kit)
          this.prepared.delete(entry)
        }
        const content=entry.content
        while(entry.stage==='parsed'&&this.now()<deadline){
          const step=content.steps.next()
          if(step.done){
            this.mark(entry,'instantiated')
            break
          }
          if(step.value){
            entry.building=true
            step.value.catch(error=>{if(!entry.cancelled)this.fail(entry,error)}).finally(()=>{
              entry.building=false
              if(entry.cancelled)this.dispose(entry)
            })
            break
          }
        }
        if(entry.building||entry.stage==='parsed')continue
        if(this.now()<deadline&&content.ready(deadline)){
          this.mark(entry,'gpu-ready')
          this.activate(entry)
        }
      }catch(error){this.fail(entry,error)}
    }
    if(worked)recordSample(this.buildTimes,this.now()-start)
  }

  private activate(entry:Entry){
    entry.content!.active(true)
    this.mark(entry,'active')
    if(entry.activatedAt===undefined){
      recordSample(this.activationMs,this.now()-entry.started)
      // Use a conservative cold estimate until enough current observations exist.
      if(this.activationMs.length>=8)this.latencyBudget=Math.max(this.startingLatency,Math.min(3,percentiles(this.activationMs).p95/1000))
    }
    entry.activatedAt=this.now()
  }
  private fail(entry:Entry,error:unknown){
    this.totalFailed++
    this.log(entry.spec.id,'failed',error instanceof Error?error.message:String(error))
    this.unload(entry,false)
    entry.retryAt=this.now()+1500
  }
  private unload(entry:Entry,cancelled:boolean){
    entry.cancelled=true
    this.prepared.delete(entry)
    if(cancelled){this.totalCancels++;this.log(entry.spec.id,'cancelled')}
    if(entry.stage==='active')entry.content?.active(false)
    if(!entry.building)this.dispose(entry)
    entry.leases.splice(0).forEach(release=>release())
    if(entry.stage!=='unloaded')this.mark(entry,'unloaded')
  }
  private dispose(entry:Entry){
    if(!entry.content)return
    const start=this.now()
    entry.content.dispose();entry.content=undefined
    this.totalDisposals++;recordSample(this.disposalTimes,this.now()-start)
  }
  private mark(entry:Entry,stage:Stage){
    entry.stage=stage
    this.log(entry.spec.id,stage,undefined,this.now()-entry.started)
  }
  private log(id:string,stage:Event['stage'],detail?:string,elapsed?:number){
    if(this.trace.length>=512)this.trace.shift()
    this.trace.push({id,stage,ms:this.now(),detail,elapsed})
  }
}
