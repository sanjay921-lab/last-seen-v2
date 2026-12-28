import test from 'node:test'
import assert from 'node:assert/strict'
import {canDrive,dismount,drive,nearbyVehicle,parkedVehicles,vehicleBody} from '../src/player/driving.ts'
import {ground,move,overlapsBody} from '../src/world/layout.ts'
import {readBook} from '../src/gameplay/case.ts'
import {streetGraph,routeFrom,approaches} from '../src/world/navigation.ts'
import {parkingRoad} from '../src/world/sector17-layout.ts'
import {WorldStream} from '../src/world/cells.ts'

const forward={throttle:1,steer:0,brake:false}
const reverse={throttle:-1,steer:0,brake:false}
const brake={throttle:0,steer:0,brake:true}
function run(v,input,frames,others=[],people=[]){
  for(let i=0;i<frames;i++)drive(v,input,1/60,others,people)
}

test('compact car, scooter and tirri respond differently to throttle, braking and steering',()=>{
  const variants=parkedVehicles().map(v=>({...v,x:113.8,z:92}))
  for(const v of variants)run(v,forward,74)
  assert.ok(variants[1].speed>variants[0].speed&&variants[0].speed>variants[2].speed)
  for(const v of variants){
    const first=v.z
    run(v,{...forward,steer:.6},33)
    assert.ok(v.yaw>.15&&v.z>first)
    run(v,brake,90)
    assert.equal(v.speed,0)
    run(v,reverse,42)
    assert.ok(v.speed<0)
    assert.ok(canDrive(v,[],[]))
  }
})

test('tight turns and reversing remain on the parking road, clear of a stationary vehicle',()=>{
  const [car,parked]=parkedVehicles()
  car.x=parked.x=114;car.z=95;parked.z=107
  run(car,forward,260,[car,parked])
  assert.ok(car.z<parked.z-2.7&&car.z>100)
  assert.ok(canDrive(car,[car,parked],[]))
  run(car,reverse,600,[car,parked])
  assert.ok(car.z>parkingRoad.z0&&car.z<97)
  car.x=parkingRoad.x1-1.0;car.z=112;car.yaw=0;car.speed=4
  run(car,{...forward,steer:1},280)
  assert.ok(canDrive(car,[],[]))
  assert.ok(car.x<parkingRoad.x1)
  assert.equal(canDrive({...car,x:88,z:60},[],[]),false)
})

test('a parked vehicle blocks Meher and motion brakes before contact with an occupied road',()=>{
  const [car]=parkedVehicles()
  car.x=114;car.z=100
  const body=vehicleBody(car)
  const feet=move({x:111,z:100},6,0,undefined,0,[body])
  assert.ok(feet.x<113.1&&!overlapsBody(feet,.28,body))
  const person={x:114,z:111,radius:.35}
  run(car,forward,340,[],[person])
  assert.ok(car.z>102&&car.z<109.1)
  assert.equal(car.speed,0)
  assert.ok(!overlapsBody(person,person.radius,vehicleBody(car)))
})

test('enter range and safe dismount reject moving vehicles and occupied side or rear exits',()=>{
  const fleet=parkedVehicles(),car=fleet[0]
  const approach={x:car.x-1.38,z:car.z}
  assert.equal(nearbyVehicle(approach,fleet),car)
  assert.equal(nearbyVehicle({x:80,z:29},fleet),undefined)
  car.speed=2
  assert.equal(nearbyVehicle(approach,fleet),undefined)
  assert.equal(dismount(car,fleet,[]),null)
  car.speed=0
  const exit=dismount(car,fleet,[{x:car.x-1.29,z:car.z,radius:.40}])
  assert.ok(exit.x>car.x)
  assert.equal(dismount(car,fleet,[
    {x:car.x-1.31,z:car.z,radius:.4},{x:car.x+1.31,z:car.z,radius:.4},
    {x:car.x,z:car.z-2.29,radius:.4},{x:car.x,z:car.z+2.29,radius:.4}
  ]),null)
})

test('failed road detail leaves the road seam, parked state and original evidence usable',async()=>{
  const stream=new WorldStream(()=>{throw new Error('expected no detail')},{
    fetcher:async()=>({ok:false,text:async()=>''})
  })
  stream.update({point:{x:114,z:106},velocity:{x:0,z:6},look:{x:0,z:1},airborne:false})
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(stream.snapshot().failed>0)
  const [car]=parkedVehicles();car.x=114;car.z=102
  run(car,forward,170)
  assert.ok(car.z>107&&stream.at(car).id==='parking-turn')
  assert.equal(ground(car),0)
  assert.ok(routeFrom(streetGraph,{x:106.6,z:120},approaches[2]))
  const jpeg='data:image/jpeg;base64,/9j/2Q=='
  assert.deepEqual(readBook(JSON.stringify({stage:2,photos:[jpeg]})),{stage:2,photos:[jpeg]})
})
