import {reachable,subjects} from '../gameplay/case.ts'
import {clamp,clearFraction,distance,walls,type Point} from './layout.ts'
import {lane} from './cell-map.ts'
import {commercialApproach,sector17Floors,sector17Route,sector17Support,jagatVolume,shopsVolume,chowkBeds,edgeBeds} from './sector17-layout.ts'

export type Link = readonly [number,number]
export type Graph = ReturnType<typeof makeGraph>
export type Route = {points:Point[],cost:number}
type Start = {node:number,cost:number}

export function makeGraph(points:readonly Point[],links:readonly Link[]){
  const neighbours=points.map(()=>[] as Start[])
  for(const [a,b] of links){
    const cost=distance(points[a],points[b])
    neighbours[a].push({node:b,cost})
    neighbours[b].push({node:a,cost})
  }
  return {points,links,neighbours}
}

// The graph is small. A linear open set avoids a queue dependency.
export function shortestPath(graph:Graph,starts:readonly Start[],goal:number){
  const target=graph.points[goal]
  if(!target)return null
  const costs=graph.points.map(()=>Infinity),previous=graph.points.map(()=>-1)
  const open=new Set<number>()
  for(const {node,cost} of starts){
    if(graph.points[node]&&cost<costs[node]){costs[node]=cost;open.add(node)}
  }
  while(open.size){
    let current=-1,estimate=Infinity
    for(const node of open){
      const score=costs[node]+distance(graph.points[node],target)
      if(score<estimate){estimate=score;current=node}
    }
    if(current===goal){
      const nodes=[]
      for(let node=current;node!==-1;node=previous[node])nodes.push(node)
      return {nodes:nodes.reverse(),cost:costs[current]}
    }
    open.delete(current)
    for(const {node,cost} of graph.neighbours[current]){
      const next=costs[current]+cost
      if(next>=costs[node])continue
      costs[node]=next;previous[node]=current;open.add(node)
    }
  }
  return null
}

export function walkableSegment(a:Point,b:Point){
  for(const {x,z} of [a,b]){
    if(x>lane.x1){
      if(!sector17Support(x,z))return false
      continue
    }
    if(x < -15.7||z < -38||z>86||(x < -10&&(z<=4||z>=12))
      ||(x>lane.x0&&(z<=lane.z0||z>=lane.z1)))return false
  }
  if((a.x < -10)!==(b.x < -10)){
    const z=a.z+(b.z-a.z)*(-10-a.x)/(b.x-a.x)
    if(z<=4||z>=12)return false
  }
  if((a.x>lane.x0)!==(b.x>lane.x0)){
    const z=a.z+(b.z-a.z)*(lane.x0-a.x)/(b.x-a.x)
    if(z<=lane.z0||z>=lane.z1)return false
  }
  return clearFraction(a,b,0,.29)===1
}

function alongSegment(p:Point,a:Point,b:Point){
  const dx=b.x-a.x,dz=b.z-a.z
  const lengthSquared=dx*dx+dz*dz
  return lengthSquared?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/lengthSquared,0,1):0
}

export function routeFrom(graph:Graph,p:Point,goal:number):Route|null{
  let snap:{point:Point,a:number,b:number,length:number}|undefined
  for(const [a,b] of graph.links){
    const left=graph.points[a],right=graph.points[b]
    const t=alongSegment(p,left,right)
    const point={x:left.x+(right.x-left.x)*t,z:left.z+(right.z-left.z)*t}
    const length=distance(p,point)
    if(length>12||(snap&&length>=snap.length)||!walkableSegment(p,point))continue
    snap={point,a,b,length}
  }
  if(!snap)return null
  const path=shortestPath(graph,[snap.a,snap.b].map(node=>({
    node,cost:snap.length+distance(snap.point,graph.points[node])
  })),goal)
  if(!path)return null
  const points=[p,snap.point,...path.nodes.map(node=>graph.points[node])]
    .filter((point,index,all)=>index===0||distance(point,all[index-1])>1e-6)
  return {points,cost:path.cost}
}

// The two pavement routes connect across the marked street crossings.
// Ends stop before the prototype barriers. The geometry lives independently of frontages.
const points:Point[]=[],links:Link[]=[]
const add=(x:number,z:number)=>points.push({x,z})-1
const west=new Map<number,number>(),east=new Map<number,number>()
// The southern crossing passes between the bench and the signal pole.
const southStripe=19.68
for(const [x,side,stops] of [
  [-7.4,west,[-36,8,southStripe,33,60,84]],
  [7.4,east,[-36,southStripe,lane.centre,33,84]]
] as const){
  let previous:number|undefined
  for(const z of stops){
    const node=add(x,z);side.set(z,node)
    if(previous!==undefined)links.push([previous,node])
    previous=node
  }
}
const southCrossing=add(0,southStripe),scooter=add(3.5,33)
links.push([west.get(southStripe)!,southCrossing],[southCrossing,east.get(southStripe)!])
links.push([west.get(33)!,scooter],[scooter,east.get(33)!])
const door=add(-10.5,8),envelope=add(-13,8),clock=add(-1.5,60)
links.push([west.get(8)!,door],[door,envelope],[west.get(60)!,clock])
const laneSeam=add(lane.seam,lane.centre),laneEnd=add(lane.x1-1,lane.centre)
links.push([east.get(lane.centre)!,laneSeam],[laneSeam,laneEnd])
let last=laneEnd
const sectorNodes=sector17Route.map(({x,z})=>{
  const node=add(x,z)
  links.push([last,node])
  last=node
  return node
})
links.push([sectorNodes[3],add(commercialApproach.x,commercialApproach.z)])
export const streetGraph=makeGraph(points,links)
export const approaches=[envelope,scooter,clock] as const

export const mapGeometry={
  roads:[
    {x0:-4.8,x1:4.8,z0:-38,z1:86},
    {x0:-10,x1:lane.x1,z0:lane.z0,z1:lane.z1}
  ],
  pavements:[-1,1].flatMap(side=>[[-38,20.5],[31.5,86]].map(([z0,z1])=>({
    x0:side<0?-10:4.8,x1:side<0?-4.8:10,z0,z1
  }))),
  sectorFloors:sector17Floors,
  planting:[...chowkBeds,...edgeBeds].map(({x,z,w,d})=>({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2})),
  buildings:[...walls.filter(wall=>wall.w>=8&&wall.high===15),jagatVolume,shopsVolume].map(({x,z,w,d})=>({
    x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2
  })),
  shop:{x0:-16,x1:-10,z0:4,z1:12},
  crossings:[19,33]
}

export class StoryGPS{
  stage=-1
  route:Route|null=null
  destination:Point|null=null
  segment=0
  fraction=0
  metres=0
  revision=0
  private offRouteSince:number|null=null
  private searchedAt=-Infinity
  private attemptedAt:Point|null=null

  constructor(graph:Graph=streetGraph,goals:readonly number[]=approaches){
    this.graph=graph
    this.goals=goals
  }
  private readonly graph:Graph
  private readonly goals:readonly number[]

  private reroute(p:Point,now:number){
    this.route=this.destination?routeFrom(this.graph,p,this.goals[this.stage]):null
    this.segment=this.fraction=0
    this.metres=this.route?.cost??0
    this.revision++
    this.searchedAt=now
    this.attemptedAt=p
    this.offRouteSince=null
  }

  update(p:Point,stage:number,now:number){
    if(stage!==this.stage){
      this.stage=stage
      const point=this.graph.points[this.goals[stage]]
      this.destination=subjects[stage]?(point??subjects[stage]):null
      this.reroute(p,now)
    }
    if(!this.destination)return
    if(!this.route){
      if(now-this.searchedAt>=1000&&this.attemptedAt&&distance(p,this.attemptedAt)>1)this.reroute(p,now)
      return
    }
    const path=this.route.points
    if(path.length<2){
      this.metres=0
      if(distance(p,this.destination)>1.5&&now-this.searchedAt>=750)this.reroute(p,now)
      return
    }
    let gap=Infinity,segment=this.segment,fraction=this.fraction
    for(let i=this.segment;i<path.length-1;i++){
      const a=path[i],b=path[i+1]
      const t=Math.max(i===this.segment?this.fraction:0,alongSegment(p,a,b))
      const deviation=Math.hypot(p.x-a.x-(b.x-a.x)*t,p.z-a.z-(b.z-a.z)*t)
      if(deviation<gap-.001){gap=deviation;segment=i;fraction=t}
    }
    if(gap<=2.2){
      this.segment=segment;this.fraction=fraction;this.offRouteSince=null
      this.metres=distance(path[segment],path[segment+1])*(1-fraction)
      for(let i=segment+1;i<path.length-1;i++)this.metres+=distance(path[i],path[i+1])
    }else{
      this.offRouteSince??=now
      if(now-this.offRouteSince>=550&&now-this.searchedAt>=750)this.reroute(p,now)
    }
  }

  get arrived(){return this.destination!==null&&this.route!==null&&this.metres<1.25}
}

export function routeApproachesAreValid(){
  return approaches.every((node,stage)=>reachable(stage,streetGraph.points[node]))
    &&links.every(([a,b])=>walkableSegment(points[a],points[b]))
}
