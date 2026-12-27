import type {Point} from '../world/layout.ts'

export function mapPoint(p:Point,centre:Point,width:number,height:number,scale:number){
  return {x:width/2+(p.x-centre.x)*scale,y:height/2-(p.z-centre.z)*scale}
}

export function mapHeading(facing:number){
  // The avatar's local forward points along +Z at zero yaw.
  return {x:Math.sin(facing),y:-Math.cos(facing)}
}
