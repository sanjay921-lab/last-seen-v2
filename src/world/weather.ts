import {clamp} from './layout.ts'
import {lane} from './cell-map.ts'
import {sector17Covers,covers,sector17Support} from './sector17-layout.ts'

export const FILL_SECONDS=16, DRAIN_SECONDS=38
export function waterLevel(level:number,raining:boolean,dt:number){
  return clamp(level+Math.max(0,dt)*(raining?1/FILL_SECONDS:-1/DRAIN_SECONDS),0,1)
}
export function poolSize(water:number,index:number){
  const delay=index*.042
  const t=clamp((water-delay)/(1-delay),0,1)
  return Math.pow(t,.68)
}
// Keep the entire length of a streak outside the covered shopfronts.
// The cross street is open to the sky between the two building rows.
export function openToRain(x:number,z:number){
  if(x>lane.x1)return sector17Support(x,z)&&!sector17Covers.some(roof=>covers(roof,x,z))
  if(x>7.75 && x<10.25 && Math.abs(z-39)<1.75)return false
  return Math.abs(x)<8.54 || (z>21 && z<30.8)
}
