import {bodyClearance,clamp,distance,move,overlapsBody,type Body,type Point} from '../world/layout.ts'
import {parkingApron,parkingRoad} from '../world/sector17-layout.ts'

export const vehicleSpecs={
  car:{label:'Compact car',width:1.67,length:3.58,top:9.2,reverse:2.75,accel:3.25,brake:6.9,turn:1.29,seat:.56},
  scooter:{label:'Scooter',width:.74,length:1.87,top:7.7,reverse:.95,accel:4.0,brake:6.0,turn:1.99,seat:.71},
  tirri:{label:'Tirri',width:1.34,length:2.64,top:6.45,reverse:1.85,accel:2.46,brake:5.25,turn:1.58,seat:.51}
}
export type VehicleKind=keyof typeof vehicleSpecs
export type Vehicle=Point&{kind:VehicleKind,yaw:number,speed:number,steer:number}
export type DriveInput={throttle:number,steer:number,brake:boolean}
type Footprint=NonNullable<Body['box']>

export function parkedVehicles():Vehicle[]{
  return [
    {kind:'car',x:119.9,z:93.5,yaw:0,speed:0,steer:0},
    {kind:'scooter',x:119.9,z:102,yaw:0,speed:0,steer:0},
    {kind:'tirri',x:119.9,z:111,yaw:0,speed:0,steer:0}
  ]
}

export function vehicleBody(v:Vehicle,padding=0):Body{
  const spec=vehicleSpecs[v.kind]
  return {x:v.x,z:v.z,radius:Math.hypot(spec.width,spec.length)/2+padding,
    box:{halfWidth:spec.width/2+padding,halfLength:spec.length/2+padding,yaw:v.yaw}}
}

function span(box:Footprint,angle:number){
  const diff=angle-box.yaw
  return Math.abs(Math.cos(diff))*box.halfWidth+Math.abs(Math.sin(diff))*box.halfLength
}

function vehicleOverlap(a:Body,b:Body){
  const A=a.box!,B=b.box!
  return [A.yaw,A.yaw+Math.PI/2,B.yaw,B.yaw+Math.PI/2].every(angle=>{
    const offset=(b.x-a.x)*Math.cos(angle)-(b.z-a.z)*Math.sin(angle)
    return Math.abs(offset)<span(A,angle)+span(B,angle)-1e-7
  })
}

export function canDrive(v:Vehicle,others:readonly Vehicle[],people:readonly Body[],ignore=v){
  const body=vehicleBody(v),shape=body.box!
  const x=span(shape,0),z=span(shape,Math.PI/2)
  if(v.x-x<parkingRoad.x0||v.x+x>parkingRoad.x1||v.z-z<parkingRoad.z0||v.z+z>parkingRoad.z1)return false
  if(others.some(other=>other!==ignore&&vehicleOverlap(body,vehicleBody(other))))return false
  return people.every(person=>!overlapsBody(person,person.radius,body))
}

function toward(n:number,goal:number,amount:number){
  return n<goal?Math.min(n+amount,goal):Math.max(n-amount,goal)
}

export function drive(v:Vehicle,input:DriveInput,dt:number,others:readonly Vehicle[],people:readonly Body[]){
  const spec=vehicleSpecs[v.kind]
  const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
  for(let i=0;i<n;i++){
    const throttle=clamp(input.throttle,-1,1)
    const reversing=v.speed*throttle<0
    const target=input.brake||reversing?0:throttle*(throttle<0?spec.reverse:spec.top)
    v.speed=toward(v.speed,target,h*(input.brake||reversing?spec.brake:throttle?spec.accel:2.2))
    v.steer=toward(v.steer,clamp(input.steer,-1,1),h*6)
    const yaw=v.yaw+v.steer*Math.sign(v.speed)*Math.min(1,Math.abs(v.speed)/2.45)*spec.turn*h
    const next={...v,x:v.x+Math.sin(yaw)*v.speed*h,z:v.z+Math.cos(yaw)*v.speed*h,yaw}
    if(!canDrive(next,others,people,v)){
      v.speed=0
      return
    }
    v.x=next.x;v.z=next.z;v.yaw=yaw
  }
}

function withinApron(p:Point){
  return p.x>parkingApron.x0+.32&&p.x<parkingApron.x1-.32&&p.z>parkingApron.z0+.32&&p.z<parkingApron.z1-.32
}

export function nearbyVehicle(p:Point,roster:readonly Vehicle[]){
  let near:Vehicle|undefined,range=1.23
  for(const v of roster){
    const d=bodyClearance(p,vehicleBody(v))
    if(d>=0&&d<range&&Math.abs(v.speed)<.5){range=d;near=v}
  }
  return near
}

export function dismount(v:Vehicle,roster:readonly Vehicle[],people:readonly Body[]):Point|null{
  if(Math.abs(v.speed)>.55)return null
  const spec=vehicleSpecs[v.kind]
  const obstacles=[...roster.map(other=>vehicleBody(other)),...people]
  for(const [across,along] of [
    [-spec.width/2-.48,0],[spec.width/2+.48,0],[0,-spec.length/2-.49],[0,spec.length/2+.49]
  ]){
    const p={
      x:v.x+across*Math.cos(v.yaw)+along*Math.sin(v.yaw),
      z:v.z-across*Math.sin(v.yaw)+along*Math.cos(v.yaw)
    }
    if(!withinApron(p)||obstacles.some(body=>overlapsBody(p,.28,body)))continue
    const path=move(v,p.x-v.x,p.z-v.z,undefined,0,obstacles.filter(body=>distance(body,v)>.001))
    if(distance(path,p)<.015)return p
  }
  return null
}
