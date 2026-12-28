import test from 'node:test'
import assert from 'node:assert/strict'
import {move,overlapsBody} from '../src/world/layout.ts'
import {Motion} from '../src/player/motion.ts'
import {Pedestrian} from '../src/player/crowd.ts'

test('sprinting and jumping from each direction cannot cross occupied pedestrian space',()=>{
  const person={x:88,z:43,radius:.32}
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
    let p={x:person.x+x*2,z:person.z+z*2}
    const motion=new Motion(p)
    assert.ok(motion.jump())
    for(let i=0;i<60;i++){
      p=motion.advance(p,-x*.113,-z*.113,1/60,[person])
      assert.ok(!overlapsBody(p,.28,person))
    }
    assert.ok(motion.grounded)
    assert.ok(Math.hypot(p.x-person.x,p.z-person.z)<.73)
  }
  const p=move({x:87,z:42.6},2,1,undefined,0,[person])
  assert.ok(p.z>43&& !overlapsBody(p,.28,person))
})

test('two pedestrians and Meher share a constrained arcade without crossing bodies',()=>{
  const meher={x:79.45,z:49,radius:.28}
  const first=new Pedestrian(5,[{x:79.45,z:45},{x:79.45,z:54}])
  const second=new Pedestrian(6,[{x:79.45,z:47},{x:79.45,z:55}])
  for(let i=0;i<420;i++){
    first.step(1/60,[meher,second.body])
    second.step(1/60,[meher,first.body])
    assert.ok(!overlapsBody(first.body,first.body.radius,second.body))
    assert.ok(!overlapsBody(second.body,second.body.radius,meher))
  }
  assert.ok(second.body.z<49)
})
