import { clamp, ground, move, shops } from '../world/layout.ts'
import type { Body, Point } from '../world/layout.ts'
import {lane} from '../world/cell-map.ts'
import {sector17Covers,covers} from '../world/sector17-layout.ts'

export const WALK=2.65, SPRINT=6.8, AIM=1.1
const gravity=17, launch=5.45
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function ceiling(p:Point){
  if(p.x>=lane.x1)return sector17Covers.find(roof=>covers(roof,p.x,p.z))?.height??Infinity
  if(p.x>lane.x0&&p.z>=lane.z0&&p.z<=lane.z1)return Infinity
  if(p.x<-10.25 && p.z>=4 && p.z<=12)return 2.63
  if(Math.abs(p.x)>8.33 && shops.some(z=>Math.abs(z-p.z)<5.3))return 2.33
  return Infinity
}

export class Motion{
  y:number
  vy=0
  grounded=true
  landing=0
  floor:number
  constructor(p:Point){this.y=this.floor=ground(p)}
  jump(){
    if(!this.grounded)return false
    this.vy=launch;this.grounded=false;this.landing=0
    return true
  }
  // Fixed maximum substep so landing and ledge contact do not depend on frame rate.
  advance(from:Point,dx:number,dz:number,dt:number,bodies:readonly Body[]=[]){
    let p=from
    const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
    for(let i=0;i<n;i++){
      const next=move(p,dx/n,dz/n,undefined,this.y,bodies)
      this.landing=Math.max(0,this.landing-h)
      this.floor=ground(next,true)
      if(this.grounded&&this.floor<this.y-.105)this.grounded=false
      if(this.grounded)this.y=this.floor
      else{
        this.y+=this.vy*h-gravity*h*h*.5
        this.vy-=gravity*h
        const max=ceiling(next)-1.76
        if(this.y>max){this.y=max;this.vy=Math.min(0,this.vy)}
        if(this.y<=this.floor){
          if(this.vy<-2)this.landing=.17
          this.grounded=true;this.y=this.floor;this.vy=0
        }
      }
      p=next
    }
    return p
  }
}

// Phase zero is mid-stance. Move the planted foot backwards by the exact
// distance covered by the body, then lift the heel on the recovery stroke.
export function footPath(phase:number,run:number,stride:number){
  const half=mix(.194,.108,run)
  const cycle=phase-Math.floor(phase)
  const offset=cycle>.5?cycle-1:cycle
  if(Math.abs(offset)<=half)return {z:-offset*stride,lift:0,pitch:0}
  const f=(cycle-half)/(1-2*half),wave=Math.sin(f*Math.PI)
  const reach=stride*half
  const z=-reach*Math.cos(Math.PI*f)-Math.sin(f*2*Math.PI)*mix(.085,.13,run)
  const lift=wave*(mix(.145,.37,run)+mix(.055,.117,run)*Math.cos(Math.PI*f))
  return {z,lift,pitch:wave*(mix(.26,.67,run)+Math.cos(f*Math.PI)*mix(.48,1.02,run))}
}

// Solve for the ankle in the sagittal plane, compensating for the small bend
// already present in the bind pose. Return local thigh and shin rotations.
export function legPose(forward:number,down:number){
  const upper=.349,lower=.367
  const bend=Math.acos(clamp((forward*forward+down*down-upper*upper-lower*lower)/(2*upper*lower),-1,1))
  const pitch=-Math.atan2(forward,down)-Math.atan2(lower*Math.sin(bend),upper+lower*Math.cos(bend))
  return {thigh:pitch+.043,knee:bend-.10}
}
