import type {Bounds, CellSpec, Connector} from './cell-map.ts'
import type {Point, Wall} from './layout.ts'

// Option A raster control: (u,v) = (944,484) at (44,26), scale 124/307.
export const sector17Cells=[
  {id:'jagat-approach',kind:'sector17',bounds:{x0:44,x1:65,z0:14,z1:54}},
  {id:'commercial-block',kind:'sector17',bounds:{x0:65,x1:78,z0:14,z1:64}},
  {id:'chowk',kind:'sector17',bounds:{x0:78,x1:104,z0:14,z1:64}},
  {id:'planted-edge',kind:'sector17',bounds:{x0:78,x1:104,z0:64,z1:84}},
  {id:'parking-walk',kind:'sector17',bounds:{x0:78,x1:104,z0:84,z1:110}},
  {id:'parking-access',kind:'sector17',bounds:{x0:104,x1:124,z0:84,z1:107}},
  {id:'parking-turn',kind:'sector17',bounds:{x0:104,x1:124,z0:107,z1:132}}
] as const satisfies readonly CellSpec[]
export type Sector17Cell=typeof sector17Cells[number]['id']

export const sector17Links=[
  {a:'lane-turn',b:'jagat-approach',axis:'x',at:44,lo:23,hi:29,height:0},
  {a:'jagat-approach',b:'commercial-block',axis:'x',at:65,lo:22,hi:30,height:0},
  {a:'commercial-block',b:'chowk',axis:'x',at:78,lo:22,hi:30,height:0},
  {a:'chowk',b:'planted-edge',axis:'z',at:64,lo:85,hi:92,height:0},
  {a:'planted-edge',b:'parking-walk',axis:'z',at:84,lo:86,hi:92,height:0},
  {a:'parking-walk',b:'parking-access',axis:'x',at:104,lo:94,hi:100,height:0},
  {a:'parking-access',b:'parking-turn',axis:'z',at:107,lo:104,hi:123.5,height:0}
] as const satisfies readonly Connector[]

export const sector17Floors:Readonly<Record<Sector17Cell,Bounds>>={
  'jagat-approach':{x0:44,x1:65,z0:21.5,z1:33.5},
  'commercial-block':{x0:65,x1:78,z0:22,z1:30},
  chowk:{x0:78,x1:104,z0:18,z1:64},
  'planted-edge':{x0:81,x1:102,z0:64,z1:84},
  'parking-walk':{x0:81,x1:104,z0:84,z1:108},
  'parking-access':{x0:104,x1:123.5,z0:86,z1:107},
  'parking-turn':{x0:104,x1:123.5,z0:107,z1:131}
}

export const covers=(b:Bounds,x:number,z:number)=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1
const floors=Object.values(sector17Floors)
export function sector17Support(x:number,z:number){
  return floors.some(bounds=>covers(bounds,x,z))
}

export function wallAlong(axis:Connector['axis'],at:number,lo:number,hi:number,depth:number,high:number):Wall{
  const mid=(lo+hi)/2,span=hi-lo
  return axis==='x'?{x:at,z:mid,w:depth,d:span,high}:{x:mid,z:at,w:span,d:depth,high}
}

export const jagatVolume:Wall={x:56.9,z:41.6,w:15.6,d:16.2,high:9.4}
export const shopsVolume:Wall={x:72.2,z:47,w:11.6,d:29,high:8.4}

// Build the visible boundary from the same openings used by the cell catalog.
export const sector17Rails=Object.entries(sector17Floors).flatMap(([id,bounds])=>{
  const edges=[
    {axis:'x',at:bounds.x0,lo:bounds.z0,hi:bounds.z1},
    {axis:'x',at:bounds.x1,lo:bounds.z0,hi:bounds.z1},
    {axis:'z',at:bounds.z0,lo:bounds.x0,hi:bounds.x1},
    {axis:'z',at:bounds.z1,lo:bounds.x0,hi:bounds.x1}
  ] as const
  return edges.flatMap(({axis,at,lo,hi})=>{
    // The lane cap already bounds the first 10 m of this edge.
    if(id==='jagat-approach'&&at===44&&axis==='x')return [wallAlong(axis,at,31.5,hi,.18,1.12)]
    // Solid elevations close their adjoining spans without a second rail.
    const openings:{lo:number,hi:number}[]=sector17Links.filter(link=>link.axis===axis&&link.at===at&&(link.a===id||link.b===id))
      .map(({lo,hi})=>({lo,hi}))
    if(id==='chowk'&&axis==='x'&&at===78)openings.push({lo:shopsVolume.z-shopsVolume.d/2,hi:shopsVolume.z+shopsVolume.d/2})
    if(id==='jagat-approach'&&axis==='z'&&at===bounds.z1)openings.push({lo:jagatVolume.x-jagatVolume.w/2,hi:jagatVolume.x+jagatVolume.w/2})
    // Shared closed spans use one physical rail, even where floor widths differ.
    if(id==='planted-edge'&&axis==='z'&&at===64)return []
    if(id==='parking-walk'&&axis==='z'&&at===84)return [wallAlong(axis,at,102,104,.18,1.12)]
    if(axis==='x'&&at===104){
      if(id==='parking-access')return []
      if(id==='parking-turn')return [wallAlong(axis,at,108,hi,.18,1.12)]
    }
    const walls:Wall[]=[]
    let start=lo
    for(const opening of openings.sort((a,b)=>a.lo-b.lo)){
      if(opening.lo>start)walls.push(wallAlong(axis,at,start,opening.lo,.18,1.12))
      start=Math.max(start,opening.hi)
    }
    if(start<hi)walls.push(wallAlong(axis,at,start,hi,.18,1.12))
    return walls
  })
})

export const arcadeCover={x0:78,x1:81.7,z0:32.5,z1:61.5,height:3.05,thickness:.48}
export const jagatCover={x0:51.03,x1:62.77,z0:31.76,z1:33.5,height:3.25,thickness:.36}
export const sector17Covers=[arcadeCover,jagatCover]
export const arcadePosts:readonly Wall[]=[34,40.5,47,53.5,60].map(z=>({x:81.35,z,w:.48,d:.55,high:arcadeCover.height}))
export const chowkFeature:Wall={x:94.4,z:46.8,w:4.4,d:6.2,high:.64,seat:true}
export const chowkBeds:readonly Wall[]=[
  {x:99.6,z:27.1,w:4.9,d:7.8,high:.6},
  {x:99.2,z:58.5,w:5.6,d:6,high:.6}
]
export const edgeBeds:readonly Wall[]=[
  {x:83.55,z:72.6,w:3.15,d:11.2,high:.68},
  {x:96.8,z:74.05,w:6.8,d:9.2,high:.68}
]
export const sector17Walls:readonly Wall[]=[
  ...sector17Rails,jagatVolume,shopsVolume,...arcadePosts,chowkFeature,...chowkBeds,...edgeBeds
]

export const sector17Route:readonly Point[]=[
  {x:44,z:26},{x:65,z:26},{x:78,z:26},{x:88.5,z:40},{x:88.5,z:64},{x:88.5,z:74},
  {x:89,z:84},{x:91,z:94},{x:98,z:101},
  {x:101,z:96.8},{x:104,z:96.8},{x:106.55,z:96.8},{x:106.55,z:123}
]
export const commercialApproach={x:80,z:44}

// The surface-parking apron lies on the service side of Street A.
export const parkingApron={x0:104,x1:123.5,z0:86,z1:131}
export const parkingRoad={x0:105.4,x1:122.6,z0:87,z1:129.75}
