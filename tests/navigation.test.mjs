import test from 'node:test'
import assert from 'node:assert/strict'
import {checkpoint,distance,relative,spawn} from '../src/world/layout.ts'
import {investigate,readBook,reachable} from '../src/gameplay/case.ts'
import {approaches,makeGraph,routeApproachesAreValid,routeFrom,shortestPath,StoryGPS,streetGraph,walkableSegment} from '../src/world/navigation.ts'
import {mapHeading,mapPoint} from '../src/ui/map-projection.ts'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`)

test('local map is centred on Meher with east right and +Z up',()=>{
  const p={x:2,z:18}
  assert.deepEqual(mapPoint(p,p,180,120,4),{x:90,y:60})
  assert.deepEqual(mapPoint({x:5,z:20},p,180,120,4),{x:102,y:52})
})

test('Meher heading is cardinal and independent of orbit yaw',()=>{
  for(const [yaw,x,y] of [[0,0,-1],[Math.PI/2,1,0],[Math.PI,0,1],[-Math.PI/2,-1,0]]){
    const arrow=mapHeading(yaw)
    close(arrow.x,x);close(arrow.y,y)
  }
  const facing=Math.PI/2
  assert.notDeepEqual(relative(1,0,0),relative(1,0,Math.PI))
  assert.deepEqual(mapHeading(facing),{x:1,y:-Math.cos(facing)})
})

function dijkstra(graph,start,goal){
  const best=graph.points.map(()=>Infinity),closed=new Set()
  best[start]=0
  for(;;){
    let current=-1
    for(let node=0;node<best.length;node++){
      if(!closed.has(node)&&Number.isFinite(best[node])&&(current===-1||best[node]<best[current]))current=node
    }
    if(current===-1)return Infinity
    if(current===goal)return best[current]
    closed.add(current)
    for(const {node,cost} of graph.neighbours[current])best[node]=Math.min(best[node],best[current]+cost)
  }
}

test('all street nodes connect, A* matches Dijkstra, and edges and photo approaches are walkable',()=>{
  assert.equal(routeApproachesAreValid(),true)
  for(let from=0;from<streetGraph.points.length;from++){
    for(let to=0;to<streetGraph.points.length;to++){
      const expected=dijkstra(streetGraph,from,to)
      assert.ok(Number.isFinite(expected))
      close(shortestPath(streetGraph,[{node:from,cost:0}],to).cost,expected)
    }
  }
  assert.equal(walkableSegment({x:-7,z:6},{x:-13,z:6}),false)
  assert.equal(walkableSegment({x:-7,z:8},{x:-13,z:8}),true)
  assert.equal(walkableSegment({x:7.4,z:38},{x:9,z:39}),false)
})

test('route uses safe segments from each checkpoint including the shop doorway',()=>{
  for(const [stage,goal] of approaches.entries()){
    const route=routeFrom(streetGraph,checkpoint(stage),goal)
    assert.ok(route)
    assert.ok(reachable(stage,route.points.at(-1)))
    let cost=0
    for(let i=1;i<route.points.length;i++){
      assert.ok(walkableSegment(route.points[i-1],route.points[i]))
      cost+=distance(route.points[i-1],route.points[i])
    }
    close(route.cost,cost)
    if(!stage)assert.ok(route.points.some(p=>p.x===-10.5&&p.z===8))
  }
})

test('destination advances, reload restores its approach, and completion clears the route',()=>{
  const gps=new StoryGPS(),jpeg='data:image/jpeg;base64,AA=='
  let book=readBook(null)
  gps.update(spawn,book.stage,0)
  for(let stage=0;stage<3;stage++){
    const approach=streetGraph.points[approaches[stage]]
    assert.deepEqual(gps.destination,approach)
    assert.ok(investigate(book,approach,true,jpeg))
    book=readBook(JSON.stringify(book))
    const restored=new StoryGPS()
    restored.update(checkpoint(book.stage),book.stage,100)
    gps.update(checkpoint(book.stage),book.stage,100)
    assert.deepEqual(restored.route,gps.route)
  }
  assert.equal(gps.route,null);assert.equal(gps.destination,null)
  gps.update(spawn,0,110)
  assert.ok(gps.route)
})

test('brief detours do not replan, sustained wrong turns reattach ahead of the player',()=>{
  const gps=new StoryGPS()
  gps.update(spawn,0,0)
  const plan=gps.route
  gps.update({x:-7.4,z:-9},0,100)
  gps.update({x:-7.4,z:-9},0,500)
  assert.equal(gps.route,plan)
  const stray={x:-7.4,z:-12}
  gps.update(stray,0,850)
  assert.notEqual(gps.route,plan)
  assert.deepEqual(gps.route.points[0],stray)
  const length=gps.metres
  gps.update({x:-7.4,z:-7},0,1110)
  assert.ok(gps.metres<length)
})

test('unreachable or off-map starts show a destination without drawing a false route',()=>{
  const graph=makeGraph([{x:0,z:0},{x:1,z:0},{x:-13,z:8}],[[0,1]])
  const gps=new StoryGPS(graph,[2])
  gps.update({x:0,z:0},0,0)
  assert.equal(gps.route,null)
  assert.deepEqual(gps.destination,{x:-13,z:8})
  assert.equal(gps.revision,1)
  gps.update({x:0,z:0},0,5000)
  assert.equal(gps.revision,1)
  assert.equal(routeFrom(streetGraph,{x:132,z:144},approaches[0]),null)
})
