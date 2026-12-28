import test from 'node:test'
import assert from 'node:assert/strict'
import {ground,move} from '../src/world/layout.ts'
import {approaches,routeFrom,streetGraph,walkableSegment} from '../src/world/navigation.ts'
import {openToRain} from '../src/world/weather.ts'
import {WorldStream} from '../src/world/cells.ts'

test('Street A stays walkable through the only opening even without parking detail',async()=>{
  const stream=new WorldStream(()=>{throw new Error('failed detail must not instantiate')},{
    fetcher:async()=>({ok:false,text:async()=>''})
  })
  stream.update({point:{x:89,z:85},velocity:{x:0,z:0},look:{x:0,z:1},airborne:false})
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(stream.snapshot().failed>=1)
  const first=move({x:89,z:80},0,12)
  assert.ok(first.z>90)
  assert.equal(ground(first),0)
  assert.ok(move(first,0,-12).z<84)
  assert.ok(move({x:92.5,z:80},0,8).z<84)
  assert.ok(move({x:90,z:106},0,8).z<108)
  assert.ok(openToRain(first.x,first.z))
})

test('the exterior parking approach routes back to the original case without a vehicle road shortcut',()=>{
  const start={x:98,z:101}
  const path=routeFrom(streetGraph,start,approaches[2])
  assert.ok(path.points.some(p=>p.z===84&&p.x===89))
  assert.ok(path.points.slice(1).every((p,i)=>walkableSegment(path.points[i],p)))
})
