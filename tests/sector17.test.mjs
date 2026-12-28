import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {WorldStream} from '../src/world/cells.ts'
import {cellSpecs,connectors,spatialIndex} from '../src/world/cell-map.ts'
import {openToRain} from '../src/world/weather.ts'
import {checkpoint,clearFraction,ground,move,orbitClearFraction} from '../src/world/layout.ts'
import {Motion,WALK,SPRINT,ceiling} from '../src/player/motion.ts'
import {approaches,routeFrom,streetGraph,walkableSegment} from '../src/world/navigation.ts'
import {readBook,subjects} from '../src/gameplay/case.ts'
import {arcadeCover,sector17Cells,sector17Links,sector17Route,sector17Support} from '../src/world/sector17-layout.ts'

test('the approved footprints and one lane opening support walking, sprinting and jumps in both directions',()=>{
  const index=spatialIndex(cellSpecs,connectors)
  assert.deepEqual(sector17Cells.slice(0,4).map(({bounds:b})=>[b.x0,b.x1,b.z0,b.z1]),[
    [44,65,14,54],[65,78,14,64],[78,104,14,64],[78,104,64,84]
  ])
  for(const {a,b,axis,at,lo,hi,height} of sector17Links){
    const across=axis==='x'?'z':'x'
    for(const side of [-1,1])for(const pace of [WALK,SPRINT])for(const jump of [false,true]){
      let point={[axis]:at-side*pace*.25,[across]:(lo+hi)/2}
      const start=point
      const motion=new Motion(point)
      assert.equal(index.at(point).id,side>0?a:b)
      if(jump)motion.jump()
      let crossed=false
      for(let frame=0;frame<54;frame++){
        const step=pace/60*side
        point=motion.advance(point,axis==='x'?step:0,axis==='z'?step:0,1/60)
        assert.equal(ground(point),height)
        assert.ok(motion.y>=height)
        if(!crossed&&side*(point[axis]-at)>0){
          crossed=true
          assert.equal(motion.grounded,!jump)
        }
      }
      assert.ok(crossed)
      assert.equal(index.at(point).id,side>0?b:a)
      assert.equal(clearFraction(start,point,1.3,.16),1)
    }
  }
})

test('resident rails and masses bound the visible floor and camera at closed edges',()=>{
  assert.equal(sector17Support(40,26),false)
  assert.equal(sector17Support(55,26),true)
  assert.equal(sector17Support(99,77),true)
  assert.equal(sector17Support(105,70),false)
  const probes=[
    [{x:41,z:22},[6,0],p=>p.x<44],
    [{x:41,z:30.5},[6,0],p=>p.x<44],
    [{x:59,z:26},[0,15],p=>p.z<33.5],
    [{x:46,z:32},[-6,0],p=>p.x>44],
    [{x:61,z:31},[8,0],p=>p.x<65],
    [{x:81,z:31},[-7,0],p=>p.x>78],
    [{x:80,z:60},[0,11],p=>p.z<64],
    [{x:92.4,z:77.8},[0,15],p=>p.z<84],
    [{x:82,z:46},[-6,0],p=>p.x>78]
  ]
  for(const [start,[dx,dz],stopped] of probes){
    assert.ok(stopped(move(start,dx,dz)))
    assert.ok(clearFraction(start,{x:start.x+dx,z:start.z+dz},.9,.16)<1)
  }
  assert.equal(ceiling({x:80,z:44}),arcadeCover.height)
  assert.equal(ceiling({x:88.5,z:44}),Infinity)
  assert.equal(orbitClearFraction({x:80,y:1.3,z:44},{x:80,y:2,z:45},.16),1)
  assert.ok(orbitClearFraction({x:80,y:1.3,z:44},{x:80,y:4,z:45},.16)<1)
  assert.equal(orbitClearFraction({x:88,y:1.3,z:44},{x:88,y:4,z:45},.16),1)
  assert.equal(ground({x:94.4,z:46.8},true),.64)
})

test('the old photo goals and a saved JPEG route correctly from the planted edge',()=>{
  const end=sector17Route.at(-1)
  const book=readBook('{"stage":2,"photos":["data:image/jpeg;base64,/9j/2Q=="]}')
  assert.deepEqual(book,{stage:2,photos:['data:image/jpeg;base64,/9j/2Q==']})
  assert.deepEqual([0,1,2,3].map(checkpoint),[
    {x:-6.9,z:-4},{x:-7.4,z:8},{x:3.5,z:32.8},{x:-2,z:56}
  ])
  assert.deepEqual(subjects.map(({x,z})=>[x,z]),[[-14.35,8.79],[5.9,35],[-9.15,60]])
  for(const goal of approaches){
    const route=routeFrom(streetGraph,end,goal)
    assert.ok(route)
    assert.ok(route.points.some(p=>p.x===44&&p.z===26))
    for(let i=1;i<route.points.length;i++)assert.ok(walkableSegment(route.points[i-1],route.points[i]))
  }
  assert.equal(walkableSegment({x:99,z:60},{x:99,z:65}),false)
})

test('Sector 17 manifests share one palette, and failed detail retries without taking away traversal',async()=>{
  const stock=url=>readFileSync('public'+url.split('?')[0],'utf8')
  const requests=[]
  let attempt=0
  const {tick,stream}=streamRig({
    fetcher:async url=>{
      requests.push(url)
      if(url.includes('chowk.json')&&++attempt===1)return {ok:false,text:async()=>''}
      return {ok:true,text:async()=>stock(url)}
    }
  })
  await tick({x:77,z:26},8)
  assert.ok(stream.active.includes('commercial-block'))
  assert.ok(stream.snapshot().events.some(e=>e.id==='chowk'&&e.stage==='failed'))
  assert.equal(move({x:76,z:26},7,0).x>78,true)
  assert.equal(ground({x:83,z:26}),0)
  await tick({x:83,z:26},110)
  assert.ok(stream.active.includes('chowk'))
  assert.equal(requests.filter(url=>url.includes('sector17-palette')).length,1)
  assert.equal(requests.filter(url=>url.includes('chowk.json')).length,2)
})

test('backtracking cancels a delayed root, disposes it once and allows a fresh detail ticket',async()=>{
  let finish,held=true
  const waiting=new Promise(resolve=>{finish=resolve})
  const {stream,tick,activated,disposed}=streamRig({
    build(id){
      if(id!=='planted-edge'||!held)return
      held=false
      return waiting
    }
  })
  const edge={x:88.5,z:67}
  await tick(edge,8)
  assert.ok(stream.requested.includes('planted-edge'))
  assert.ok(!stream.active.includes('planted-edge'))
  assert.ok(move(edge,0,-8).z<64)
  assert.equal(ground(edge),0)

  await tick({x:40,z:26},10)
  finish()
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(stream.snapshot().events.some(e=>e.id==='planted-edge'&&e.stage==='cancelled'))
  assert.equal(disposed.filter(id=>id==='planted-edge').length,1)
  assert.equal(activated.includes('planted-edge'),false)

  await tick(edge,8)
  assert.ok(stream.active.includes('planted-edge'))
  await tick({x:-6,z:26},8)
  assert.equal(disposed.filter(id=>id==='planted-edge').length,2)
  assert.equal(stream.downloads.referenced,0)
})

function streamRig({fetcher,build=()=>{}}={}){
  const activated=[],disposed=[]
  let ms=0
  const stream=new WorldStream(({id})=>({
    steps:(function*(){yield build(id)})(),
    ready:()=>true,
    active:enabled=>{if(enabled)activated.push(id)},
    drawn:()=>true,
    dispose:()=>disposed.push(id)
  }),{
    specs:sector17Cells,
    connectors:sector17Links.slice(1),
    fetcher:fetcher??(async url=>({ok:true,text:async()=>readFileSync('public'+url.split('?')[0],'utf8')})),
    now:()=>ms
  })
  return {activated,disposed,stream,async tick(point,count){
    for(let i=0;i<count;i++){
      ms+=17
      stream.update({point,velocity:{x:0,z:0},look:{x:1,z:0},airborne:false})
      await new Promise(resolve=>setImmediate(resolve))
    }
  }}
}

test('new rain follows the same resident floor and arcade roof as traversal',()=>{
  for(const [x,z] of [[60.2,23.8],[93,54.8],[88.5,74]]){
    assert.equal(sector17Support(x,z),true)
    assert.equal(openToRain(x,z),true)
  }
  assert.equal(openToRain(80,44),false)
  assert.equal(openToRain(57,32.2),false)
  assert.equal(openToRain(89,140),false)
  assert.equal(openToRain(-12,8),false)
})
