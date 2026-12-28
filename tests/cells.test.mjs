import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {WorldStream,preloadDistance} from '../src/world/cells.ts'
import {TextAssets} from '../src/world/asset-cache.ts'
import {cellSpecs,connectors,lane,spatialIndex} from '../src/world/cell-map.ts'
import {move,ground,laneSeats,setLaneCollision,laneCollisionOwners} from '../src/world/layout.ts'
import {Motion,SPRINT,WALK} from '../src/player/motion.ts'

const read=url=>fs.readFileSync('public'+url.split('?')[0],'utf8')
const stock=async url=>({ok:true,text:async()=>read(url)})
const settle=()=>new Promise(resolve=>setImmediate(resolve))
const laneKit='/world/assets/lane-kit.json?v=1'

function rig({makePart,fetcher=stock}={}){
  let ms=0
  const requests=[],disposed=[],instantiated=[]
  const stream=new WorldStream(spec=>{
    instantiated.push(spec.id)
    return {
      steps:(function*(){yield makePart?.(spec.id)})(),
      ready:()=>true,active:()=>{},drawn:()=>true,
      dispose:()=>disposed.push(spec.id)
    }
  },{now:()=>ms,fetcher:(url,options)=>{requests.push(url);return fetcher(url,options)}})
  async function tick(point,velocity={x:0,z:0},count=8,airborne=false){
    for(let i=0;i<count;i++){
      ms+=17
      stream.update({point,velocity,look:{x:0,z:1},airborne})
      stream.presented()
      await settle()
    }
  }
  return {stream,tick,requests,disposed,instantiated}
}

test('bounds, connector directions and continuous sprint lookahead are defined in two dimensions',()=>{
  const index=spatialIndex(cellSpecs,connectors)
  assert.equal(index.at({x:0,z:26}).id,'junction')
  assert.equal(index.at({x:18,z:26}).id,'lane-entry')
  assert.equal(index.at({x:32,z:26}).id,'lane-turn')
  assert.equal(index.at({x:32,z:40}),undefined)
  assert.deepEqual(index.neighbours('lane-entry'),['junction','lane-turn'])
  for(const connector of connectors){
    const p=connector.axis==='x'?{x:connector.at,z:(connector.lo+connector.hi)/2}:{x:(connector.lo+connector.hi)/2,z:connector.at}
    assert.equal(ground(p),connector.height)
    for(const side of [-1,1]){
      const q={...p,[connector.axis]:p[connector.axis]+side*.001}
      assert.equal(ground(q),connector.height)
      assert.equal(index.at(q).id,side<0?connector.a:connector.b)
    }
  }
  assert.ok(preloadDistance(SPRINT,1.6)>preloadDistance(WALK,1.6))
  assert.throws(()=>spatialIndex(cellSpecs,[{...connectors[0],at:9}]),/Invalid connector/)
})

test('prefetch, resource deduplication, active support pins, retention and real eviction',async()=>{
  const {stream,tick,requests,disposed}=rig()
  await tick({x:-6.9,z:-4})
  assert.deepEqual(stream.active,['books','junction'])
  assert.deepEqual(stream.snapshot().pinned,['books'])
  const edge={x:24,z:26}
  await tick(edge,{x:SPRINT,z:0},8,true)
  assert.ok(stream.active.includes('lane-turn'))
  assert.deepEqual(stream.snapshot().pinned,['lane-entry','lane-turn'])
  assert.equal(requests.filter(url=>url===laneKit).length,1)
  const stages=stream.snapshot().events.filter(e=>e.id==='lane-turn').map(e=>e.stage)
  assert.deepEqual(stages,['requested','downloaded','parsed','instantiated','gpu-ready','active','drawn'])
  await tick({x:-6,z:26})
  await tick({x:-6.9,z:72})
  assert.ok(disposed.includes('lane-turn')&&disposed.includes('lane-entry'))
  const all=stream.snapshot().events
  assert.ok(all.some(e=>e.id==='lane-entry'&&e.stage==='retained'))
  await tick(edge,{x:SPRINT,z:0})
  assert.equal(requests.filter(url=>url===laneKit).length,1)
  assert.equal(requests.filter(url=>url.includes('lane-turn.json')).length,1)
  assert.ok(stream.bytes>0&&stream.bytes<64*1024)
})

test('readiness shares the construction deadline and defers activation until all checks finish',async()=>{
  let ms=0,checks=0,activations=0
  const remaining=[]
  const stream=new WorldStream(()=>({
    steps:(function*(){ms+=1.5;yield})(),
    ready(deadline){
      remaining.push(deadline-ms)
      if(ms+.75>deadline)return false
      while(checks<2&&ms+.75<=deadline){ms+=.75;checks++}
      return checks===2
    },
    active:enabled=>{if(enabled)activations++},
    drawn:()=>true,
    dispose:()=>{}
  }),{now:()=>ms,fetcher:stock,specs:[cellSpecs[0]],connectors:[]})
  const frame=()=>stream.update({point:{x:0,z:-32},velocity:{x:0,z:0},look:{x:0,z:1},airborne:false})
  frame()
  await settle()
  ms=17;frame()
  assert.deepEqual(remaining,[.5])
  assert.equal(checks,0)
  assert.equal(activations,0)
  assert.deepEqual(stream.requested,['books'])
  ms=34;frame()
  assert.deepEqual(remaining,[.5,2])
  assert.equal(checks,2)
  assert.equal(activations,1)
  assert.deepEqual(stream.active,['books'])
})

test('unloading prevents late work from activating and disposes the stale root exactly once',async()=>{
  let finish
  const held=new Promise(resolve=>{finish=resolve})
  const {stream,tick,disposed}=rig({makePart:id=>id==='arcade'?held:undefined})
  await tick({x:0,z:80})
  assert.ok(stream.requested.includes('arcade'))
  await tick({x:0,z:-32})
  finish();await settle()
  assert.ok(!stream.active.includes('arcade'))
  assert.equal(disposed.filter(id=>id==='arcade').length,1)
  assert.ok(stream.snapshot().events.some(e=>e.id==='arcade'&&e.stage==='cancelled'))
})

test('unknown dependencies and failed network assets do not instantiate or alter permanent collision',async()=>{
  const corrupt=rig({fetcher:async url=>({ok:true,text:async()=>read(url).replace('gouache','absent')})})
  await corrupt.tick({x:0,z:-32})
  assert.deepEqual(corrupt.instantiated,[])
  assert.ok(corrupt.stream.snapshot().failed>=1)
  const bad=rig({fetcher:async url=>url===laneKit?{ok:false,text:async()=>''}:stock(url)})
  await bad.tick({x:24,z:26})
  assert.ok(!bad.stream.active.includes('lane-entry'))
  assert.ok(bad.stream.snapshot().failed>=1)
  for(const z of [4,54]){
    const p=move({x:0,z:z-3},0,6)
    assert.ok(Math.abs(p.z-(z+3))<1e-8);assert.equal(ground(p),0)
  }
  assert.equal(ground(move({x:9,z:26},6,0)),0)
})

test('two asset consumers share a pending download and only the last release aborts it',async()=>{
  let signal,complete
  const cache=new TextAssets((url,init)=>{
    signal=init.signal
    return new Promise((resolve,reject)=>{
      complete=()=>resolve({ok:true,text:async()=>url})
      signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true})
    })
  },30,2)
  const a=cache.acquire('/kit'),b=cache.acquire('/kit')
  await settle()
  assert.equal(cache.started,1)
  a.release();assert.equal(signal.aborted,false)
  complete();assert.equal(await b.promise,'/kit');b.release()
  const c=cache.acquire('/different')
  await settle()
  const rejected=assert.rejects(c.promise,/aborted/)
  c.release();await rejected
  assert.equal(cache.aborted,1)
  assert.equal(cache.size,1)
})

test('idle cache is bounded and an active shared reference stays available under pressure',async()=>{
  const cache=new TextAssets(async key=>({ok:true,text:async()=>key.repeat(4)}),48,2)
  const owner=cache.acquire('shared')
  await owner.promise
  for(let i=0;i<15;i++){
    const asset=cache.acquire('temp-'+i)
    await asset.promise;asset.release()
    assert.ok(cache.bytes<=48&&cache.size<=2)
  }
  const reused=cache.acquire('shared')
  assert.equal(await reused.promise,'shared'.repeat(4))
  assert.equal(cache.hits,1)
  owner.release();reused.release()
  assert.equal(cache.referenced,0)
})

test('lane proxy and active seat have the same contact and 24 airborne seam crossings keep support',()=>{
  const seat=laneSeats['lane-entry'],at={x:seat.x,z:seat.z}
  const original=ground(at,true)
  setLaneCollision('lane-entry',true)
  try{
    assert.deepEqual(laneCollisionOwners(),['lane-entry'])
    assert.equal(ground(at,true),original)
    assert.ok(Math.abs(move({x:seat.x-2,z:seat.z},2,0).x-(seat.x-seat.w/2-.28))<1e-8)
  }finally{setLaneCollision('lane-entry',false)}
  assert.equal(ground(at,true),original)
  for(let i=0;i<24;i++){
    const x=i%2===0?lane.x0:lane.seam,sign=i%4<2?1:-1
    let point={x:x-sign*1.85,z:lane.centre}
    const motion=new Motion(point)
    motion.jump()
    let airborneAtSeam=false
    for(let f=0;f<60;f++){
      const before=point
      point=motion.advance(point,sign*SPRINT/60,0,1/60)
      if((before.x-x)*(point.x-x)<=0)airborneAtSeam||=!motion.grounded
      assert.ok(motion.y>=0&&motion.floor===0)
    }
    assert.ok(airborneAtSeam&&motion.grounded)
    assert.ok(sign*(point.x-x)>4)
  }
  assert.ok(move({x:40,z:26},20,0).x>lane.x1)
  assert.ok(move({x:40,z:22},20,0).x<lane.x1)
  assert.ok(move({x:27,z:26},0,20).z<lane.z1)
})
