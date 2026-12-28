import {actorPaths,distance,move,type Body,type Point} from '../world/layout.ts'

const localPaths=[
  [{x:52,z:28.8},{x:63.4,z:27.9}],
  [{x:82.65,z:36},{x:82.65,z:53.9}],
  [{x:79.45,z:45.1},{x:79.45,z:56.2}],
  [{x:87,z:52},{x:88.5,z:61.5}],
  [{x:87.5,z:67.5},{x:90.1,z:77.4}],
  [{x:108.1,z:116},{x:119.2,z:116}]
]
export const pedestrianPaths=[
  ...actorPaths.map(([x,z,to])=>[{x,z},{x,z:to}]),
  ...localPaths
]

export class Pedestrian {
  readonly body:Body
  readonly index:number
  private readonly path:readonly Point[]
  private end=1
  private wait=0
  private blocked=0
  phase=0
  facing=0
  speed=0
  constructor(index:number,path:readonly Point[]){
    this.index=index
    this.path=path
    this.body={...path[0],radius:.30+(index%3)*.018}
  }

  step(dt:number,others:readonly Body[]){
    if(this.wait>0){
      this.wait-=dt
      this.speed=0
      return
    }
    const target=this.path[this.end]
    const before={x:this.body.x,z:this.body.z}
    const dx=target.x-before.x,dz=target.z-before.z,length=Math.hypot(dx,dz)
    if(length<.12){
      this.end=1-this.end
      this.wait=.7+(this.index%4)*.27
      this.speed=0
      return
    }
    const pace=Math.min((.93+(this.index%5)*.069)*dt,length)/length
    const point=move(before,dx*pace,dz*pace,undefined,0,others,this.body.radius)
    const travelled=distance(before,point)
    this.speed=travelled/Math.max(dt,.001)
    if(travelled>.0004){
      this.body.x=point.x;this.body.z=point.z
      this.facing=Math.atan2(point.x-before.x,point.z-before.z)
      this.phase+=travelled*6
      this.blocked=0
    }else if((this.blocked+=dt)>1.05+(this.index%3)*.23){
      this.end=1-this.end
      this.blocked=0
      this.wait=.55+(this.index%4)*.14
    }
  }
}

export function crowdState(){
  return pedestrianPaths.map((path,index)=>new Pedestrian(index,path))
}
