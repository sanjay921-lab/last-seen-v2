import type {Point} from './layout.ts'
import {sector17Cells,sector17Links} from './sector17-layout.ts'

export type Bounds={x0:number,x1:number,z0:number,z1:number}
export type CellSpec={id:string,bounds:Bounds,kind:'frontage'|'lane'|'sector17'}
export type Connector={a:string,b:string,axis:'x'|'z',at:number,lo:number,hi:number,height:number}

export const lane={x0:10,x1:44,z0:20.5,z1:31.5,seam:26,centre:26}
export const cellSpecs:readonly CellSpec[]=[
  {id:'books',kind:'frontage',bounds:{x0:-17,x1:10,z0:-40,z1:4}},
  {id:'junction',kind:'frontage',bounds:{x0:-17,x1:10,z0:4,z1:54}},
  {id:'arcade',kind:'frontage',bounds:{x0:-17,x1:10,z0:54,z1:88}},
  {id:'lane-entry',kind:'lane',bounds:{x0:lane.x0,x1:lane.seam,z0:lane.z0,z1:lane.z1}},
  {id:'lane-turn',kind:'lane',bounds:{x0:lane.seam,x1:lane.x1,z0:lane.z0,z1:lane.z1}},
  ...sector17Cells
]
export const connectors:readonly Connector[]=[
  {a:'books',b:'junction',axis:'z',at:4,lo:-4.65,hi:4.65,height:0},
  {a:'junction',b:'arcade',axis:'z',at:54,lo:-4.65,hi:4.65,height:0},
  {a:'junction',b:'lane-entry',axis:'x',at:lane.x0,lo:lane.z0,hi:lane.z1,height:0},
  {a:'lane-entry',b:'lane-turn',axis:'x',at:lane.seam,lo:lane.z0,hi:lane.z1,height:0},
  ...sector17Links
]

export const contains=(b:Bounds,p:Point)=>p.x>=b.x0&&p.x<b.x1&&p.z>=b.z0&&p.z<b.z1
export function distanceTo(b:Bounds,p:Point){
  return Math.hypot(Math.max(b.x0-p.x,0,p.x-b.x1),Math.max(b.z0-p.z,0,p.z-b.z1))
}

export function spatialIndex(specs:readonly CellSpec[],links:readonly Connector[]){
  const sizes=specs.map(({bounds:b})=>Math.max(b.x1-b.x0,b.z1-b.z0)).sort((a,b)=>a-b)
  const span=sizes[Math.floor(sizes.length/2)]||1
  const byId=new Map(specs.map(spec=>[spec.id,spec]))
  if(byId.size!==specs.length)throw new Error('Duplicate cell ID')
  const buckets=new Map<string,CellSpec[]>(),adjacent=new Map<string,string[]>()
  const bucket=(x:number,z:number)=>x+'/'+z
  const bin=(metres:number)=>Math.floor(metres/span)
  for(const spec of specs){
    const b=spec.bounds
    if(!(b.x1>b.x0&&b.z1>b.z0))throw new Error('Invalid bounds for '+spec.id)
    for(let x=bin(b.x0);x<=bin(b.x1);x++)for(let z=bin(b.z0);z<=bin(b.z1);z++){
      const key=bucket(x,z),current=buckets.get(key)??[]
      if(current.some(({bounds:c})=>b.x0<c.x1&&b.x1>c.x0&&b.z0<c.z1&&b.z1>c.z0))throw new Error('Overlapping cells')
      current.push(spec);buckets.set(key,current)
    }
  }
  for(const link of links){
    const a=byId.get(link.a)?.bounds,b=byId.get(link.b)?.bounds
    const {axis,at,lo,hi}=link
    const cross=axis==='x'?'z':'x'
    if(!a||!b||!(a[axis+'1' as 'x1'|'z1']===at&&b[axis+'0' as 'x0'|'z0']===at)
      ||lo<Math.max(a[cross+'0' as 'x0'|'z0'],b[cross+'0' as 'x0'|'z0'])
      ||hi>Math.min(a[cross+'1' as 'x1'|'z1'],b[cross+'1' as 'x1'|'z1'])
      ||!(hi>lo)||!Number.isFinite(link.height))throw new Error('Invalid connector '+link.a+' / '+link.b)
    for(const [from,to] of [[link.a,link.b],[link.b,link.a]]){
      const neighbours=adjacent.get(from)??[]
      neighbours.push(to);adjacent.set(from,neighbours)
    }
  }
  return {
    at(p:Point){return buckets.get(bucket(bin(p.x),bin(p.z)))?.find(spec=>contains(spec.bounds,p))},
    near(p:Point,radius:number){
      const found=new Set<CellSpec>()
      for(let x=bin(p.x-radius);x<=bin(p.x+radius);x++)for(let z=bin(p.z-radius);z<=bin(p.z+radius);z++){
        for(const spec of buckets.get(bucket(x,z))??[])if(distanceTo(spec.bounds,p)<=radius)found.add(spec)
      }
      return found
    },
    neighbours(id:string){return adjacent.get(id)??[]}
  }
}
