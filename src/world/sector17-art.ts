import type {Studio} from '../render/light'
import {Paint,v,seeded} from '../render/geometry'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Wall} from './layout'
import type {LaneKit} from './cells'
import {panel} from './shops'
import {
  arcadeCover,arcadePosts,chowkBeds,chowkFeature,edgeBeds,jagatCover,jagatVolume,
  sector17Floors,sector17Rails,shopsVolume
} from './sector17-layout'

const stone='c6ac89',stoneEdge='eed2a3',shadeStone='9d846e',metal='465356'

export function makeSector17Base(s:Studio){
  const paving=new Paint(),structures=new Paint()
  const floorColours=['a69b88','bbaa94','c8b197','bbaa8e']
  Object.values(sector17Floors).forEach(({x0,x1,z0,z1},i)=>{
    paving.box((x0+x1)/2,-.081,(z0+z1)/2,x1-x0,.162,z1-z0,floorColours[i])
  })

  for(const rail of sector17Rails){
    const acrossX=rail.w>rail.d,length=acrossX?rail.w:rail.d
    structures.box(rail.x,.21,rail.z,rail.w,.42,rail.d,shadeStone)
    structures.box(rail.x,.44,rail.z,rail.w+.06,.065,rail.d+.06,stoneEdge)
    for(const y of [.71,1.08])structures.box(rail.x,y,rail.z,rail.w,.08,rail.d,metal)
    const posts=Math.ceil(length/2.9)
    for(let i=0;i<=posts;i++){
      const t=(i/posts-.5)*length
      structures.box(rail.x+(acrossX?t:0),.765,rail.z+(acrossX?0:t),.13,.71,.13,metal)
    }
  }

  // Authored massing in the mapped plot. Jagat's elevations are provisional.
  const j=jagatVolume
  structures.box(j.x,j.high/2,j.z,j.w,j.high,j.d,'c99e79')
  structures.box(j.x+1.04,10.7,j.z+2.25,11.8,2.6,10.4,'ad7d64')
  structures.box(j.x,9.44,j.z,j.w+.29,.29,j.d+.24,stoneEdge)
  structures.box(56.9,jagatCover.height+jagatCover.thickness/2,(jagatCover.z0+jagatCover.z1)/2,
    jagatCover.x1-jagatCover.x0,jagatCover.thickness,jagatCover.z1-jagatCover.z0,'926251')
  const c=shopsVolume
  structures.box(c.x,c.high/2,c.z,c.w,c.high,c.d,'b68164')
  structures.box(c.x-.45,8.6,c.z-8,9.8,1.15,9.1,'b78560')
  structures.box(c.x-.8,8.54,c.z+8.8,9.1,.73,7.3,'a17760')
  const canopy=arcadeCover
  structures.box((canopy.x0+canopy.x1)/2,canopy.height+canopy.thickness/2,(canopy.z0+canopy.z1)/2,
    canopy.x1-canopy.x0,canopy.thickness,canopy.z1-canopy.z0,stone)
  for(const post of arcadePosts){
    structures.box(post.x,post.high/2,post.z,post.w,post.high,post.d,stone)
    structures.box(post.x,post.high-.16,post.z,post.w+.16,.21,post.d+.14,stoneEdge)
  }

  const seat=chowkFeature
  structures.box(seat.x,.26,seat.z,seat.w-.12,.52,seat.d-.12,shadeStone)
  structures.box(seat.x,.58,seat.z,seat.w,.12,seat.d,stone)
  for(const bed of [...chowkBeds,...edgeBeds]){
    structures.box(bed.x,bed.high/2,bed.z,bed.w,bed.high,bed.d,stone)
    paving.box(bed.x,bed.high+.006,bed.z,bed.w-.38,.012,bed.d-.38,'78874e')
  }
  paving.mesh('Sector 17 resident paving and soil',s.paint)
  s.cast(structures.mesh('Sector 17 resident architecture and boundaries',s.paint))
}

function pavingRect(p:Paint,x0:number,x1:number,z0:number,z1:number,colour:string,y=.009){
  p.face([v(x0,y,z0),v(x1,y,z0),v(x1,y,z1),v(x0,y,z1)],colour,v(0,1,0))
}

function bandedWalk(p:Paint,x0:number,x1:number,z0:number,z1:number){
  for(const z of [z0,z1-.3]){
    pavingRect(p,x0,x1,z,z+.3,'967861')
    pavingRect(p,x0,x1,z+.23,z+.3,stoneEdge,.012)
  }
  const rows=Math.ceil((x1-x0)/1.6)
  for(let i=1;i<rows;i++){
    const x=x0+(x1-x0)*i/rows
    pavingRect(p,x-.035,x+.035,z0+.34,z1-.34,'a4907e')
  }
}

function paintedBatch(s:Studio,root:TransformNode,p:Paint,name:string,shadows=false){
  const mesh=p.mesh(name,s.paint)
  mesh.parent=root
  if(shadows)s.cast(mesh)
}

function* cinema(s:Studio,root:TransformNode,kit:LaneKit){
  const p=new Paint(),windows=new Paint()
  const face=jagatVolume.z-jagatVolume.d/2
  // Stepped front, central entrance and tall flanking fins set the silhouette.
  p.box(56.9,1.45,face-.035,7.6,2.9,.16,'544848')
  for(const x of [53.8,56.9,60]){
    p.box(x,1.27,face-.14,2.55,2.42,.15,'72746e')
    p.box(x,1.25,face-.23,.11,2.5,.06,kit.trim)
    p.box(x,1.05,face-.235,.29,.057,.05,'c9a67d')
  }
  for(const x of [49.7,52.35,61.45,64.1]){
    p.box(x,4.18,face-.14,.45,8.36,.51,stone)
    p.box(x,4.23,face-.417,.10,8.25,.058,stoneEdge)
  }
  p.box(56.9,3.59,face-1.67,11.74,.16,.14,stoneEdge)
  p.box(56.9,4.08,face-.23,11.1,1.04,.34,kit.trim)
  yield
  for(const x of [51.2,62.65]){
    p.box(x,5.65,face-.043,2.05,4.5,.10,'775c53')
    for(let i=0;i<7;i++)p.box(x+(i-3)*.27,5.65,face-.14,.075,4.3,.15,'d9b28b')
    p.box(x,3.42,face-.2,2.19,.18,.3,stoneEdge)
  }
  for(const y of [6.4,7.65]){
    p.box(56.9,y,face-.05,7.75,1.06,.1,'875e57')
    for(let i=0;i<5;i++){
      const x=54.05+i*1.42
      p.box(x,y,face-.115,1.23,.73,.12,'4d5961')
      windows.box(x+.2,y+.22,face-.181,.7,.055,.025,'bd9967')
    }
  }
  for(const x of [53,55,57,59,61])windows.box(x,3.23,face-.85,.29,.05,.19,'eabf85')
  yield
  paintedBatch(s,root,p,'Jagat · provisional canopy, screen and entrance',true)
  yield
  windows.mesh('Jagat · warm canopy lights',s.lit).parent=root
  yield
  panel(s,root,56.9,4.09,face-.42,7.3,.87,'J A G A T   C I N E M A',kit.trim,'fff1c8')
  yield
  const walk=new Paint()
  bandedWalk(walk,44,65,22.25,33.07)
  for(const x of [47,48,63,64])pavingRect(walk,x-.065,x+.065,23,29,'ddd0ab',.014)
  paintedBatch(s,root,walk,'Street D · pedestrian paving')
}

function* commercial(s:Studio,root:TransformNode,kit:LaneKit){
  const p=new Paint(),glow=new Paint()
  const bays=[
    {z:36.05,w:6.4,trim:'956047',glass:'46595b',screen:false},
    {z:43.2,w:7.3,trim:'547471',glass:'566361',screen:true},
    {z:50.65,w:7.4,trim:'a27451',glass:'4b5661',screen:false},
    {z:58.05,w:6.6,trim:'7b6356',glass:'48545d',screen:true}
  ]
  for(const {z,w,trim,glass,screen} of bays){
    p.box(78.035,1.39,z,.11,2.78,w,'5c4d46')
    p.box(78.1,.34,z,.14,.68,w,trim)
    p.box(78.165,2.69,z,.19,.39,w,trim)
    for(const offset of [-.44,-.18,.17,.44]){
      p.box(78.12,1.46,z+w*offset,.16,1.54,.12,'c2aa8a')
    }
    p.box(78.095,1.48,z-w*.295,.08,1.45,w*.24,glass)
    p.box(78.101,1.52,z+w*.305,.08,1.54,w*.26,glass)
    p.box(78.133,1.20,z,.12,2.37,w*.25,screen?'586c69':'79675d')
    p.box(78.196,1.13,z+w*.093,.055,.052,.18,'d8bb82')
    for(const y of [4.54,6.64]){
      p.box(78.015,y,z,.11,1.46,w*.78,'755749')
      const divisions=screen?6:3
      for(let i=0;i<divisions;i++){
        const at=z+w*.68*((i+.5)/divisions-.5)
        p.box(78.139,y,at,.25,1.31,w*.62/divisions,screen?'d8b998':glass)
        if(!screen)p.box(78.287,y+.04,at,.18,1.65,.095,'d9b998')
      }
      p.box(78.33,y-.71,z,.72,.13,w*.83,stoneEdge)
    }
    glow.box(79.25,3.043,z,.4,.035,.085,'ebbd75')
    yield
  }
  for(const y of [3.59,8.35])p.box(78.15,y,47,.62,.25,28.95,stoneEdge)
  for(const z of [33,39.6,46.8,54.5,61]){
    p.box(78.16,5.7,z,.33,4.85,.47,kit.plaster)
    p.box(78.359,5.74,z,.075,4.57,.085,stoneEdge)
  }
  paintedBatch(s,root,p,'Commercial arcade · varied recessed shopfronts and screens',true)
  yield
  glow.mesh('Commercial arcade · shop lights',s.lit).parent=root
  yield
  panel(s,root,78.285,2.7,43.2,4.55,.32,'PAPER  &  PRINT',kit.trim,'fff0cd',-Math.PI/2)
  yield
  const walk=new Paint()
  bandedWalk(walk,65,78,22.35,29.65)
  for(let z=33;z<61;z+=1.85)pavingRect(walk,78.15,81.6,z,z+.056,'927a68')
  paintedBatch(s,root,walk,'Commercial passage and arcade · stone courses')
}

function* plaza(s:Studio,root:TransformNode,kit:LaneKit){
  const paving=new Paint()
  // Large slabs and inset courses leave clear space around the route.
  for(const x of [82.25,84,100.25,102]){
    pavingRect(paving,x,x+.36,19,63.7,'ac8a6d')
    pavingRect(paving,x+.08,x+.14,19,63.7,stoneEdge,.013)
  }
  for(const z of [20.6,31.6,58.9,62.3]){
    pavingRect(paving,82.35,102.3,z,z+.22,'a3856f')
  }
  yield
  const rng=seeded(1704)
  for(let row=0;row<15;row++){
    const z=21.3+row*2.77
    for(let i=0;i<7;i++){
      const x=85+i*2.15+row%2*.18
      if(rng()>.45)pavingRect(paving,x,x+2.07,z,z+2.68,rng()>.5?'c2ac92':'cdb49b')
    }
    if(row%4===3)yield
  }
  for(const z of [36.5,54.2])for(let i=0;i<5;i++){
    const x=90.8+i*1.7
    pavingRect(paving,x,x+1.16,z,z+.29,kit.plaster,.016)
    pavingRect(paving,x+.26,x+.89,z-.29,z+.58,'b29276',.019)
  }
  paintedBatch(s,root,paving,'Chowk · inset stone paving')
  yield
  const seat=new Paint()
  const {x,z,w,d,high}=chowkFeature
  for(const edge of [-1,1]){
    const side=x+edge*(w/2-.2)
    for(let i=0;i<8;i++){
      seat.box(side,high+.006,z+(i-3.5)*.68,.32,.012,.61,i%2?kit.wood:'a67c5c')
    }
    seat.box(x,.46,z+edge*(d/2+.016),w-.45,.085,.025,'dac49d')
  }
  // A flush geometric inlay, with no projection into the walking path.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    seat.rod(v(x,high+.007,z),v(x+1.15*Math.cos(a),high+.007,z+1.15*Math.sin(a)),.006,kit.trim,.006,4)
  }
  paintedBatch(s,root,seat,'Chowk · low stone seat and brass inlay')
  yield
  yield* grove(s,root,kit,chowkBeds,'Chowk shade gardens',1617)
}

function* grove(s:Studio,root:TransformNode,kit:LaneKit,beds:readonly Wall[],name:string,seed:number){
  const rand=seeded(seed)
  for(const [index,bed] of beds.entries()){
    const p=new Paint()
    const spots=bed.w<5?[[bed.x,bed.z-bed.d*.27],[bed.x+.32,bed.z+bed.d*.25]]:
      [[bed.x+bed.w*.19,bed.z-bed.d*.22],[bed.x-bed.w*.13,bed.z+.2],[bed.x+bed.w*.16,bed.z+bed.d*.24]]
    for(const [x,z] of spots){
      const base=v(x,bed.high,z)
      const fork=v(x+.19,2.38+rand()*.38,z-.12)
      p.rod(base,fork,.13,'6d5140',.085,7)
      for(let k=0;k<5;k++){
        const a=k*2.4
        const d=.52+rand()*.64
        const tip=v(x+Math.cos(a)*d,3.05+rand()*.97,z+Math.sin(a)*d)
        p.rod(fork,tip,.062,'826449',.028,6)
        p.oval(tip.x,tip.y+.43,tip.z,.9+rand()*.32,.62+rand()*.2,1.01,
          k%3===0?'a1a857':kit.foliage,8,4,.33,rand)
      }
      yield
    }
    for(let i=0;i<9;i++){
      const x=bed.x+(rand()-.5)*(bed.w-.8),z=bed.z+(rand()-.5)*(bed.d-.65)
      p.oval(x,bed.high+.08,z,.27+rand()*.21,.19,.3,i%2?'a49d55':'727f4d',7,3,.27,rand)
    }
    yield
    paintedBatch(s,root,p,name+' · '+(index+1),true)
    yield
  }
}

function* planting(s:Studio,root:TransformNode,kit:LaneKit){
  yield* grove(s,root,kit,edgeBeds,'Planted edge garden',1749)
  const walk=new Paint()
  for(const x of [86,91.95])pavingRect(walk,x,x+.34,64.1,79.75,'9f805f')
  for(let z=65.3;z<80;z+=1.25)pavingRect(walk,86.35,91.93,z,z+.058,'a48b75')
  for(let i=0;i<5;i++)pavingRect(walk,85+i*1.4,86.15+i*1.4,79.1,79.33,'d2b995',.014)
  paintedBatch(s,root,walk,'Planted edge · garden passage')
}

export function sector17Parts(s:Studio,root:TransformNode,id:string,kit:LaneKit){
  switch(id){
    case 'jagat-approach':return cinema(s,root,kit)
    case 'commercial-block':return commercial(s,root,kit)
    case 'chowk':return plaza(s,root,kit)
    case 'planted-edge':return planting(s,root,kit)
    default:throw new Error('Unknown Sector 17 cell '+id)
  }
}
