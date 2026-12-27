import test from 'node:test'
import assert from 'node:assert/strict'
import {ground} from '../src/world/layout.ts'
import {Motion,WALK,SPRINT,footPath} from '../src/player/motion.ts'
import {FILL_SECONDS,DRAIN_SECONDS,waterLevel,poolSize,openToRain} from '../src/world/weather.ts'

test('rain columns cover the street and avoid the whole shop, its canopy and the tea stall',()=>{
 for(let x=-16;x<=-8.6;x+=.2)for(let z=4;z<12;z+=.2)assert.equal(openToRain(x,z),false)
 assert.equal(openToRain(8.6,39),false)
 assert.ok(openToRain(-8,8)&&openToRain(0,12)&&openToRain(11,25))
})
test('puddles fill locally, drain gradually and resume from current volume',()=>{
 let level=0
 for(let i=0;i<8;i++)level=waterLevel(level,true,.5)
 assert.equal(level,.25)
 assert.ok(poolSize(level,0)>poolSize(level,3))
 assert.ok(poolSize(level,0)<.5)
 assert.equal(waterLevel(level,true,FILL_SECONDS),1)
 const drained=waterLevel(1,false,2)
 assert.ok(drained>.85&&drained<1)
 assert.ok(waterLevel(drained,true,.1)<1)
 assert.equal(waterLevel(.7,false,DRAIN_SECONDS),0)
})
test('jump uses one impulse, is stable across frame rates and lands on existing terrain',()=>{
 for(const fps of [20,30,60,144]){
  let p={x:-7,z:0}
  const m=new Motion(p)
  assert.ok(m.jump())
  let apex=0
  for(let i=0;i<fps;i++){
   p=m.advance(p,0,SPRINT/fps,1/fps)
   apex=Math.max(apex,m.y-m.floor)
   if(i===Math.round(fps*.3))assert.equal(m.jump(),false)
  }
  assert.ok(Math.abs(apex-.8736)<.01)
  assert.ok(m.grounded)
  assert.equal(m.y,ground(p))
  assert.ok(Math.abs(p.z-SPRINT)<1e-6)
  assert.ok(m.jump())
 }
})
test('low awnings stop upward travel, shop entrance and shutters stay collision-safe',()=>{
 for(const z of [6,8]){
  let p={x:-8.8,z}
  const m=new Motion(p)
  m.jump()
  for(let i=0;i<60;i++){
   p=m.advance(p,-SPRINT/60,0,1/60)
   if(p.x>=-10.25)assert.ok(m.y+1.76<2.331)
  }
  assert.ok(z===6?p.x>-10:p.x<-12)
  assert.ok(m.grounded)
 }
})
test('bench blocks walking, supports a jump landing and permits stepping off',()=>{
 let p={x:4.55,z:18}
 const m=new Motion(p)
 p=m.advance(p,1.1,0,.5)
 assert.ok(p.x<5.2)
 assert.ok(m.y<.2)
 m.jump()
 p=m.advance(p,.55,0,.52)
 p=m.advance(p,0,0,.25)
 assert.equal(m.y,.76)
 assert.ok(m.grounded)
 p=m.advance(p,-1.2,0,.7)
 assert.equal(m.y,ground(p))
})
test('grounded stride tracks movement and sprint recovery raises the heel',()=>{
 assert.ok(WALK>2.4&&SPRINT>6)
 const delta=.02
 for(const [run,length] of [[0,1.92],[1,3.42]]){
  const start=footPath(0,run,length),step=footPath(delta,run,length)
  assert.equal(step.lift,0)
  assert.ok(Math.abs(start.z-step.z-delta*length)<1e-6)
 }
 assert.ok(footPath(.45,1,3.42).lift>2*footPath(.45,0,1.92).lift)
})
