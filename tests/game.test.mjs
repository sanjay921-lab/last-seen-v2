import test from 'node:test'
import assert from 'node:assert/strict'
import {move,relative,ground,clearFraction,spawn,checkpoint} from '../src/world/layout.ts'
import {fresh,readBook,investigate,reachable} from '../src/gameplay/case.ts'

test('camera-relative walk and diagonal speed cap',()=>{
 const a=relative(1,0,Math.PI/2),d=relative(1,1,-.7)
 assert.ok(Math.abs(a.x-1)<1e-8&&Math.abs(a.z)<1e-8)
 assert.ok(Math.abs(Math.hypot(d.x,d.z)-1)<1e-8)
})
test('entrance and ramp remain traversable in both directions',()=>{
 const p=move(spawn,0,12)
 const inside=move(p,-15,0)
 assert.ok(inside.x<-13&&inside.x>-14.3)
 assert.equal(ground(inside),.25)
 assert.equal(reachable(0,inside),true)
 assert.ok(move(inside,7,0).x>-8)
})
test('fast traversal cannot cross shutters, street limits, or counter',()=>{
 const p=move({x:-7,z:6},-55,0)
 assert.ok(p.x>-10)
 assert.ok(move({x:0,z:0},0,100).z<86.5)
 assert.ok(move({x:-11,z:8},-100,0).x>-14.3)
 assert.ok(clearFraction({x:-8,z:6},{x:-15,z:6},1.3)<.4)
 assert.equal(clearFraction({x:-8,z:8},{x:-13,z:8},1.3),1)
})
test('a clue requires location, stage order and a framed shot',()=>{
 const book=fresh(),near={x:4,z:32},jpeg='data:image/jpeg;base64,AA=='
 assert.equal(investigate(book,near,true,jpeg),false)
 assert.ok(investigate(book,{x:-13,z:8}))
 assert.equal(investigate(book,near,false,jpeg),false)
 assert.equal(investigate(book,near,true,''),false)
 assert.ok(investigate(book,near,true,jpeg))
 const saved=readBook(JSON.stringify(book))
 assert.deepEqual(saved,book)
 assert.ok(investigate(saved,{x:-3,z:57},true,jpeg))
 assert.equal(investigate(saved,near,true,jpeg),false)
 assert.equal(saved.stage,3)
})
test('corrupt or mismatched notes are discarded',()=>{
 for(const raw of ['','{}','{"stage":2,"photos":[]}','{"stage":3,"photos":["x","y"]}'])
  assert.deepEqual(readBook(raw),fresh())
})
test('lamp blocks the clock from one angle, sidestepping clears the sight line',()=>{
 assert.equal(reachable(2,{x:-1.2,z:54}),false)
 assert.equal(reachable(2,{x:-1.2,z:60}),true)
})
test('all saved checkpoints are reachable and clear of collision',()=>{
 for(let stage=0;stage<=3;stage++){
  const p=checkpoint(stage)
  assert.deepEqual(move(p,0,0),p)
 }
})
