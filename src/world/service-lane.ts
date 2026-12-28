import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Paint,seeded,v} from '../render/geometry'
import type {Studio} from '../render/light'
import {lane} from './cell-map'
import {laneBarriers,laneSeats,type Wall} from './layout'
import {panel} from './shops'
import type {LaneKit} from './cells'

const ochre='b58c61',iron='434d50'

function seatMesh(p:Paint,seat:Wall,wood:string,base:string,detail:boolean){
  const {x,z,w,d,high}=seat
  p.box(x,.22,z,w-.18,.44,d-.16,base)
  p.box(x,high-.079,z,w,.158,d,wood)
  if(detail)for(let i=-2;i<=2;i++){
    p.box(x,high+.001,z+i*.23,w-.09,.004,.014,'604b40')
  }
}

export function makeLaneBase(s:Studio){
  const rails=new Paint(),marks=new Paint(),rng=seeded(1744)
  for(const {x,z,w,d,high} of laneBarriers){
    const isEnd=d>w,length=isEnd?d:w
    for(let i=0;i<=Math.ceil(length/2.5);i++){
      const u=length*(i/Math.ceil(length/2.5)-.5)
      rails.box(x+(isEnd?0:u),.51,z+(isEnd?u:0),.17,1.02,.17,iron)
    }
    for(const y of [.44,high-.05])rails.box(x,y,z,w,.075,d,isEnd?'b47c49':iron)
    if(isEnd)for(const offset of [-.53,.53]){
      rails.box(x-.10,.76,z+offset,.10,.44,.78,offset>0?'f5c36c':'845b40')
    }
  }
  for(const z of [lane.z0+.51,lane.z1-.51])marks.box((lane.x0+lane.x1)/2,.006,z,lane.x1-lane.x0,.006,.08,'ba986b')
  for(let i=0;i<105;i++){
    marks.box(11+rng()*31,.007,21+rng()*10,.04+rng()*.31,.006,.06+rng()*.18,i%3?'62606a':'aaa08a')
  }
  // The existing cross street already supplies the continuous ground surface.
  s.cast(rails.mesh('service lane railings',s.paint))
  marks.mesh('service lane painted edges',s.street)
  const proxies=new Map<string,ReturnType<Paint['mesh']>>()
  for(const [id,seat] of Object.entries(laneSeats)){
    const paint=new Paint()
    seatMesh(paint,seat,ochre,'a09378',false)
    proxies.set(id,paint.mesh(id+' · seat proxy',s.paint))
  }
  return proxies
}

export function laneParts(s:Studio,root:TransformNode,id:string,kit:LaneKit){
  const near=id==='lane-entry',seat=laneSeats[id]
  const side=near?-1:1
  return [()=>{
    const paint=new Paint()
    seatMesh(paint,seat,kit.wood,kit.plaster,true)
    for(let i=0;i<4;i++){
      const x=seat.x+(-1.03+i*.69),z=side<0?lane.z0+.47:lane.z1-.47
      paint.oval(x,.26,z,.24,.29,.27,kit.plaster,8,4)
      paint.oval(x,.68,z,.33,.36,.31,kit.foliage,8,4)
      paint.rod(v(x,.38,z),v(x+.11,.93,z+.04),.022,kit.trim)
    }
    const mesh=paint.mesh(id+' · painted street furniture',s.paint)
    mesh.parent=root;s.cast(mesh)
  },()=>{
    const paint=new Paint()
    const x=near?13.95:39.7
    const postZ=side<0?lane.z0+.12:lane.z1-.13
    const z=side<0?lane.z0+1.5:lane.z1-1.5
    // Mount the board clear of the existing walls and above Meher's jump height.
    paint.box(x,1.45,postZ,.12,2.9,.11,iron)
    paint.box(x,2.75,(postZ+z)/2,.12,.11,Math.abs(postZ-z)+.16,iron)
    paint.box(x,2.92,z,.13,.43,1.84,kit.trim)
    const mesh=paint.mesh(id+' · sign frame',s.paint)
    mesh.parent=root
    panel(s,root,x-.072,2.92,z,1.78,.38,near?'SERVICE LANE':'↑  CHOWK',kit.trim,'fff0cd',Math.PI/2)
  }]
}
