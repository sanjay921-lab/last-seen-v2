import {lane} from './cell-map.ts'
import {chowkFeature,sector17Covers,sector17Links,sector17Support,sector17Walls,wallAlong} from './sector17-layout.ts'

// Local metres. This is an authored test route, independent of the sheet coordinates.
export type Point = {x:number, z:number}
export type Body = Point&{
  radius:number
  box?:{halfWidth:number,halfLength:number,yaw:number}
}
export type Wall = {x:number,z:number,w:number,d:number,high:number,seat?:boolean}
export const spawn = { x:-6.9, z:-4 }
export const shops = [8, -1, 17, -11, -22, -33, 37, 48, 60, 72, 83]
export const trees = [-35,-23,-12,1,16,37.25,49,65,80]
export const lamps = [-28,-7,12,39,57,74]
export const scooters = [[-5.75,4.7],[-5.9,-13],[5.9,12],[5.9,35],[-5.95,55],[5.8,70]]
export const actorPaths = [
  [-8.5,13,20], [7.2,-12,17], [8.3,34,59], [-7.5,40,68], [7.8,5,-10]
]
export function checkpoint(stage:number):Point{
  const points=[spawn,{x:-7.4,z:8},{x:3.5,z:32.8},{x:-2,z:56}]
  return {...(points[stage]??spawn)}
}
const walls:Wall[]=[]
function block(x:number,z:number,w:number,d:number,high=15) { walls.push({x,z,w,d,high}) }
for (const side of [-1,1]) {
  for(const z of trees) block(side*5.55,z,.62,.62)
  for(const z of lamps) block(side*5.1,z,.18,.18)
  for(const z of [20.3,31.7]) block(side*5.2,z,.25,.25)
  block(14*side,59.75,8,56.5)
  block(14*side,-18,8,44)
  block(14*side,16.25,8,8.5)
}
block(14,8,8,8)
block(-16.6,8,1.2,8)
block(-10,5.43,.45,2.86)
block(-10,10.57,.45,2.86)
block(-14.75,8,.9,5.6,1.28)
block(-13,4.55,5.8,1.1,2.3)
block(-13,11.45,5.8,1.1,2.3)
block(8.9,39,2,3.2,2.75)
for (const [x,z] of scooters) block(x,z,.78,1.94,1.32)
export const benches=[-18,18,45,70]
for (const z of benches){
  walls.push({x:5.76,z,w:.68,d:2.4,high:.76,seat:true})
  block(6.06,z,.12,2.4,1.28)
}
for (const z of [-38.5,86.5]) block(0,z,21,.25,1.15)
export {walls}

const pedestrianOpening=sector17Links[0]
export const laneBarriers:readonly Wall[]=[
  {x:(lane.x0+lane.x1)/2,z:lane.z0,w:lane.x1-lane.x0,d:.15,high:1.05},
  {x:(lane.x0+lane.x1)/2,z:lane.z1,w:lane.x1-lane.x0,d:.15,high:1.05},
  wallAlong('x',lane.x1,lane.z0,pedestrianOpening.lo,.19,1.15),
  wallAlong('x',lane.x1,pedestrianOpening.hi,lane.z1,.19,1.15)
]
export const laneSeats:Readonly<Record<string,Wall>>={
  'lane-entry':{x:18.4,z:22.35,w:2.7,d:1.45,high:.61,seat:true},
  'lane-turn':{x:34.5,z:29.55,w:3.1,d:1.5,high:.61,seat:true}
}
const liveLane=new Map<string,Wall>()
const collisionWalls:Wall[]=[]
function syncCollision(){
  collisionWalls.splice(0,collisionWalls.length,...walls,...laneBarriers,...sector17Walls,
    ...Object.entries(laneSeats).map(([id,proxy])=>liveLane.get(id)??proxy))
}
syncCollision()

// A loaded seat replaces its exact resident proxy. The surface stays solid during loading and eviction.
export function setLaneCollision(id:string,detail:boolean){
  if(!laneSeats[id])throw new Error('Unknown collision owner '+id)
  if(detail)liveLane.set(id,{...laneSeats[id]})
  else liveLane.delete(id)
  syncCollision()
}
export const laneCollisionOwners=()=>[...liveLane.keys()]

export const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export function ground({x,z}:Point,includeSeats=false){
  if(x>lane.x0&&x<=lane.x1&&z>=lane.z0&&z<=lane.z1){
    if(includeSeats)for(const [id,proxy] of Object.entries(laneSeats)){
      const seat=liveLane.get(id)??proxy
      if(Math.abs(x-seat.x)<seat.w/2+.2&&Math.abs(z-seat.z)<seat.d/2+.2)return seat.high
    }
    return 0
  }
  if(x>=lane.x1&&sector17Support(x,z)){
    const {x:cx,z:cz,w,d,high}=chowkFeature
    if(includeSeats&&Math.abs(x-cx)<=w/2+.2&&Math.abs(z-cz)<=d/2+.2)return high
    return 0
  }
  if(includeSeats&&Math.abs(x-5.76)<.62&&benches.some(at=>Math.abs(z-at)<1.48))return .76
  // Dropped kerbs at both pedestrian crossings.
  const offset=Math.abs(x)-4.7
  const sidewalk=.16*clamp(offset*4,0,1)*clamp((Math.abs(z-26)-5.5)*.7,0,1)
  if(x<-9.99 && z>=4 && z<=12) return .16+.09*clamp((-x-10)*2,0,1)
  return sidewalk
}
export function bodyClearance(a:Point,b:Body){
  const dx=a.x-b.x,dz=a.z-b.z
  if(!b.box)return Math.hypot(dx,dz)-b.radius
  const {yaw,halfWidth,halfLength}=b.box
  const x=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))-halfWidth
  const z=Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))-halfLength
  return Math.hypot(Math.max(0,x),Math.max(0,z))+Math.min(0,Math.max(x,z))
}

export function overlapsBody(a:Point,radius:number,b:Body){
  if(b.box)return bodyClearance(a,b)<radius-1e-9
  return (a.x-b.x)**2+(a.z-b.z)**2<(radius+b.radius)**2-1e-9
}

export function move(from:Point,dx:number,dz:number,obstacles=collisionWalls,feet=0,bodies:readonly Body[]=[],radius=.28):Point{
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12))
  const p={...from}
  for(let i=0;i<steps;i++){
    const delta={x:dx/steps,z:dz/steps}
    for(const body of bodies){
      if(body.box)continue
      const x=p.x-body.x,z=p.z-body.z
      const length=x*x+z*z,into=delta.x*x+delta.z*z
      if(into<0&&overlapsBody({x:p.x+delta.x,z:p.z+delta.z},radius,body)){
        delta.x-=into*x/length
        delta.z-=into*z/length
      }
    }
    for(const axis of ['x','z'] as const){
      const previous=p[axis]
      p[axis]+=delta[axis]
      for(const b of obstacles){
        if(b.seat && feet>=b.high)continue
        if(Math.abs(p.x-b.x)<b.w/2+radius && Math.abs(p.z-b.z)<b.d/2+radius){
          const r=radius+(axis==='x'?b.w:b.d)/2
          p[axis]=b[axis]+(p[axis]<b[axis]?-r:r)
        }
      }
      if(p.x>lane.x1&&!sector17Support(p.x,p.z))p[axis]=previous
      if(bodies.some(body=>overlapsBody(p,radius,body)&&
        (body.box?bodyClearance(p,body)<=bodyClearance({...p,[axis]:previous},body):
          Math.abs(p[axis]-body[axis])<=Math.abs(previous-body[axis]))))p[axis]=previous
    }
    if(p.x>lane.x1)continue
    p.x=clamp(p.x,p.z>4&&p.z<12?-15.7:-10,p.z>lane.z0&&p.z<lane.z1?lane.x1:lane.x0)
    p.z=clamp(p.z,-38,86)
  }
  return p
}
// Slab intersection for the orbit boom and unobstructed camera evidence.
export function clearFraction(a:Point,b:Point,height:number,pad=0){
  let closest=1
  for(const w of collisionWalls){
    if(w.high<height)continue
    let lo=0,hi=1
    for(const k of ['x','z'] as const){
      const delta=b[k]-a[k],r=(k==='x'?w.w:w.d)/2+pad,off=w[k]-a[k]
      if(Math.abs(delta)<1e-6){if(Math.abs(off)>r)hi=-1;continue}
      const left=(off-r)/delta,right=(off+r)/delta
      lo=Math.max(lo,Math.min(left,right))
      hi=Math.min(hi,Math.max(left,right))
    }
    if(lo<=hi)closest=Math.min(closest,lo)
  }
  return closest
}
type CameraPoint=Point&{y:number}
function roofFraction(a:CameraPoint,b:CameraPoint,roof:typeof sector17Covers[number],pad:number,limit:number){
  if(Math.max(a.x,b.x)<roof.x0-pad||Math.min(a.x,b.x)>roof.x1+pad||
    Math.max(a.y,b.y)<roof.height-pad)return limit
  let entry=0,exit=limit
  for(const [axis,min,max] of [
    ['x',roof.x0,roof.x1],['y',roof.height,roof.height+roof.thickness],['z',roof.z0,roof.z1]
  ] as const){
    const delta=b[axis]-a[axis]
    if(Math.abs(delta)<1e-6){
      if(a[axis]<min-pad||a[axis]>max+pad)return limit
      continue
    }
    const first=(min-pad-a[axis])/delta,last=(max+pad-a[axis])/delta
    entry=Math.max(entry,Math.min(first,last))
    exit=Math.min(exit,Math.max(first,last))
    if(entry>exit)return limit
  }
  return entry
}
export function orbitClearFraction(a:CameraPoint,b:CameraPoint,pad:number){
  let limit=clearFraction(a,b,1.3,pad)
  for(const roof of sector17Covers)limit=roofFraction(a,b,roof,pad,limit)
  return limit
}
export function relative(forward:number,right:number,yaw:number){
  const scale=Math.max(1,Math.hypot(forward,right))
  return {x:(forward*Math.sin(yaw)+right*Math.cos(yaw))/scale,z:(forward*Math.cos(yaw)-right*Math.sin(yaw))/scale}
}
