import type {Studio} from '../render/light'
import {Paint,v,seeded} from '../render/geometry'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Wall} from './layout'
import type {LaneKit} from './cells'
import {panel} from './shops'
import {
  arcadeCover,arcadePosts,chowkBeds,chowkFeature,edgeBeds,jagatCover,jagatVolume,
  parkingApron,parkingRoad,sector17Floors,sector17Rails,shopsVolume
} from './sector17-layout'

const stone='c6ac89',stoneEdge='eed2a3',shadeStone='9d846e',metal='465356'

export function makeSector17Base(s:Studio){
  const paving=new Paint(),structures=new Paint()
  const floorColours=['9d9381','ad9f88','bfa98d','b6a78d','ae9d83']
  Object.entries(sector17Floors).forEach(([id,{x0,x1,z0,z1}],i)=>{
    if(id==='parking-access'||id==='parking-turn')return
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
  const front=c.x+c.w/2
  structures.box(c.x,5.72,c.z,c.w,c.high-3.04,c.d,'b68164')
  structures.box(c.x-.29,1.52,c.z,c.w-.58,3.04,c.d,'936d57')
  // The continuous stone sill marks the resident wall line along the recessed display bays.
  structures.box(front-.18,.19,c.z,.36,.38,c.d,'977760')
  for(const z of [32.72,39.32,46.83,54.45,61.28])
    structures.box(front-.27,1.73,z,.54,2.69,.44,'b58b6b')
  // Keep the facade rhythm readable from Chowk while its display detail is out of range.
  for(const y of [4.54,6.64]){
    for(const z of [36.05,43.2,50.65,58.05])
      structures.box(front+.017,y,z,.045,1.43,4.78,'7c655b')
    structures.box(front+.14,y-.70,47,.32,.091,28.63,'c5a281')
    structures.box(c.x-c.w/2-.036,y-.70,37.12,.103,.115,9,'c5a281')
  }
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
    structures.box(bed.x,bed.high+.006,bed.z,bed.w-.38,.012,bed.d-.38,'78874e')
  }
  edgeBuildings(structures)
  const apron=parkingApron
  paving.box((apron.x0+apron.x1)/2,-.085,(apron.z0+apron.z1)/2,apron.x1-apron.x0,.17,
    apron.z1-apron.z0,'555766')
  const road=parkingRoad
  for(const x of [road.x0-.17,road.x1+.17]){
    structures.box(x,.055,(road.z0+road.z1)/2,.28,.11,road.z1-road.z0,'aa9582')
  }
  for(const z of [road.z0-.14,road.z1+.14]){
    structures.box((road.x0+road.x1)/2,.093,z,road.x1-road.x0,.186,.26,'c6ae89')
  }
  paving.mesh('Sector 17 resident stone pavement',s.street)
  s.cast(structures.mesh('Sector 17 resident architecture and boundaries',s.paint))
}

// Closed backdrops behind the existing boundaries. Their entrances face the playable space.
function edgeBuildings(p:Paint){
  // Cinema annex and projection stair close the approach sightline.
  p.box(44.6,2.06,37.1,6.1,4.12,6.4,'b3886c')
  p.box(43.32,3.22,38.34,2.8,6.44,3.18,'a17561')
  p.box(44.6,3.99,33.84,6.36,.22,.37,stoneEdge)
  p.box(45,1.67,33.88,3.28,2.68,.25,'665853')
  for(const x of [43.72,45,46.28])p.box(x,1.71,33.7,.12,2.43,.17,'a58467')
  // A low civic range, with a taller stair bay and a stepped parapet at Chowk.
  p.box(109.1,2.98,45.5,7.7,5.96,23.1,'af8670')
  p.box(108.85,3.89,51.5,8.35,7.78,5.9,'a37965')
  p.box(105.28,5.68,44.1,.56,.35,20.63,stoneEdge)
  p.box(104.93,2.57,44.05,.68,.25,18.85,'b38e71')
  for(const [z,w] of [[35.84,2.18],[40.04,2.9],[45.54,4.18],[52.01,2.89]]){
    p.box(105.20,1.44,z,.21,2.12,w,'685953')
    p.box(105.02,1.41,z,.24,.081,w-.13,'b89672')
    p.box(105.205,4.13,z,.16,1.29,w*.8,'58675f')
    p.box(105.085,4.13,z,.13,1.34,.115,'c7ac87')
  }
  for(const y of [2.38,3.74,5.10,6.42])
    p.box(104.63,y,51.64,.14,.68,2.27,'7d685d')
  // Service court edges frame the trees and leave the center of Street A open.
  p.box(76.9,2.48,77.2,6.25,4.96,10.12,'b89476')
  p.box(80.08,4.73,76.92,.25,.38,10.26,'d1b590')
  for(const z of [74.2,78.7]){
    p.box(80.09,2.2,z,.16,2.78,3.26,'7f6a5c')
    for(let row=0;row<5;row++)p.box(80.21,1.34+row*.38,z,.08,.065,3.06,'b08c70')
  }
  p.box(108.35,2.65,74.2,7.4,5.3,10.86,'9c8571')
  p.box(108.38,5.18,74.2,7.81,.24,11.19,stoneEdge)
  p.box(104.52,2.05,74.84,.34,3.12,6.95,'615a53')
  for(const z of [72.05,74.8,77.54])p.box(104.29,2.25,z,.28,2.71,.23,'c6a280')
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
  for(const [x,tone] of [[51.35,'8c5548'],[62.35,'597272']] as const){
    p.box(x,1.68,face-.09,.93,1.36,.12,'a17e5d')
    p.box(x,1.68,face-.167,.79,1.21,.024,tone)
    p.box(x,2.08,face-.184,.60,.09,.018,'e2c697')
    p.box(x,1.32,face-.184,.48,.04,.018,'dfbf91')
    p.box(x,1.43,face-.184,.62,.04,.018,'c9ab82')
  }
  p.box(56.9,2.77,face-.23,7.61,.26,.29,'8d654d')
  p.box(56.9,2.89,face-.39,7.75,.07,.076,'c3a37e')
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
  walk.mesh('Street D · pedestrian paving',s.street).parent=root
}

function* commercial(s:Studio,root:TransformNode,kit:LaneKit){
  const p=new Paint(),glow=new Paint()
  const bays=[
    {z:36.05,w:6.4,trim:'86543c',glass:'465958',kind:'shutter'},
    {z:43.2,w:7.3,trim:'527371',glass:'435957',kind:'paper'},
    {z:50.65,w:7.4,trim:'966947',glass:'505865',kind:'cloth'},
    {z:58.05,w:6.6,trim:'796057',glass:'474e53',kind:'counter'}
  ]
  for(const {z,w,trim,glass,kind} of bays){
    p.box(77.435,1.47,z,.10,2.78,w,'514640')
    p.box(77.72,2.64,z,.52,.28,w,trim)
    p.box(77.89,2.78,z,.27,.09,w,stoneEdge)
    const left=z-w*.37,right=z+w*.37
    if(kind==='shutter'){
      p.box(77.53,1.36,z,.11,1.92,w*.69,'505953')
      for(let i=0;i<12;i++)p.box(77.603,.48+i*.144,z,.043,.046,w*.68,'718077')
      p.box(77.75,1.38,right,.28,2.04,.14,trim)
    }else{
      p.box(77.53,1.45,z,.13,1.99,w*.79,glass)
      p.box(77.67,.76,z,.30,.13,w*.72,trim)
      for(const end of [left,right])p.box(77.72,1.48,end,.22,2.04,.1,'c4a685')
      if(kind==='paper'){
        for(const y of [1.08,1.44,1.81]){
          p.box(77.65,y,z-.91,.22,.055,2.97,'887257')
          for(let i=0;i<7;i++){
            const height=.16+i%3*.059
            const color=['c9ad75','a67b64','75908a','d0bd98'][i%4]
            p.box(77.675,y+.028+height/2,z-2.23+i*.38,.16,height,.30,color)
          }
        }
        p.box(77.82,1.39,z+1.53,.22,2.07,.06,'b08f6b')
      }else if(kind==='cloth'){
        for(let i=0;i<6;i++){
          const color=['aa745e','c7a47d','708181','a29371','a76c5b','667f79'][i]
          p.box(77.67,1.55+i%2*.08,z-1.8+i*.65,.13,.84+i%3*.21,.46,color)
          p.box(77.75,1.52+i%2*.08,z-1.8+i*.65,.038,.06,.46,'d0ba94')
        }
      }else{
        p.box(77.71,1.12,z-.43,.39,.12,w*.64,'d1aa75')
        for(let i=0;i<5;i++){
          const at=z-1.45+i*.39
          p.rod(v(77.69,1.18,at),v(77.69,1.35,at),.111,'a78964',.135,6)
        }
        p.box(77.62,1.79,z+1.38,.07,1.13,.76,'a28b6c')
      }
    }
    yield
    const screen=kind==='paper'||kind==='counter'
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
  // Turn the arcade's cornice and screened upper windows around its visible end.
  const end=shopsVolume.x-shopsVolume.w/2
  for(const y of [3.63,6.01,8.28])p.box(end-.08,y,37.12,.31,.19,9.03,stoneEdge)
  for(const z of [34.18,36.47,38.76]){
    p.box(end-.027,5.02,z,.11,2.12,1.67,'765e54')
    for(let i=0;i<4;i++)p.box(end-.10,5.02,z+(i-1.5)*.33,.14,1.84,.11,'be9875')
  }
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
  walk.mesh('Commercial passage and arcade · stone courses',s.street).parent=root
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
      if(rng()>.23)pavingRect(paving,x,x+2.07,z,z+2.67,
        ['c3ad90','b39a82','c9b49a','bba78d'][Math.floor(rng()*4)])
    }
    if(row%4===3)yield
  }
  // A quiet field of dark stone sets the seating court apart from the through route.
  for(const x of [91.3,97.7]){
    pavingRect(paving,x,x+.36,42.8,50.9,'8f7560',.017)
    pavingRect(paving,x+.38,x+.474,42.8,50.9,'e0c597',.019)
  }
  for(const z of [42.8,50.54]){
    pavingRect(paving,91.3,98.06,z,z+.36,'8f7560',.017)
  }
  for(let i=0;i<10;i++){
    const z=43.1+i*.77
    pavingRect(paving,90.72,91.11,z,z+.32,'b19678',.015)
  }
  paving.mesh('Chowk · staggered stone slabs and seat court',s.street).parent=root
  yield
  const seat=new Paint()
  const {x,z,w,d,high}=chowkFeature
  for(const edge of [-1,1]){
    const side=x+edge*(w/2-.2)
    for(let i=0;i<8;i++){
      seat.box(side,high+.006,z+(i-3.5)*.68,.32,.012,.61,i%2?kit.wood:'a67c5c')
    }
    seat.box(x,.46,z+edge*(d/2+.016),w-.45,.085,.025,'dac49d')
    for(let i=0;i<6;i++)seat.box(x+(i-2.5)*.63,.275,z+edge*(d/2+.018),.54,.15,.032,
      i%2?'94715b':'a3856e')
  }
  // A flush stone inlay gives the seat a legible center from the through path.
  const inlayY=high+.007
  const center=v(x,inlayY,z)
  const tips=[v(x-1.61,inlayY,z),v(x,inlayY,z-2.10),v(x+1.61,inlayY,z),v(x,inlayY,z+2.10)]
  for(let i=0;i<4;i++){
    const inner=center.add(tips[i].subtract(center).scale(.81))
    const next=tips[(i+1)%4],innerNext=center.add(next.subtract(center).scale(.81))
    seat.face([center,inner,innerNext],i%2?'af9274':'b9a083',v(0,1,0))
    seat.face([inner,tips[i],next,innerNext],i%2?'856c59':'98806a',v(0,1,0))
  }
  paintedBatch(s,root,seat,'Chowk · low stone seat and brass inlay')
  yield
  yield* grove(s,root,kit,chowkBeds,'Chowk shade gardens',1617,true)
}

function* grove(s:Studio,root:TransformNode,kit:LaneKit,beds:readonly Wall[],name:string,seed:number,civic=false){
  const rand=seeded(seed)
  for(const [index,bed] of beds.entries()){
    const p=new Paint()
    const spots=bed.w<5?[[bed.x,bed.z-bed.d*.27],[bed.x+.32,bed.z+bed.d*.25]]:
      [[bed.x+bed.w*.19,bed.z-bed.d*.22],[bed.x-bed.w*.13,bed.z+.2],[bed.x+bed.w*.16,bed.z+bed.d*.24]]
    for(const [x,z] of spots){
      const base=v(x,bed.high,z)
      const spread=.86+rand()*.35
      const fork=v(x+.19,2.38+rand()*.57,z-.12)
      p.rod(base,fork,.13,'6d5140',.085,7)
      for(let k=0;k<5;k++){
        const a=k*2.4
        const d=(.52+rand()*.64)*spread
        const tip=v(x+Math.cos(a)*d,3.05+rand()*.97,z+Math.sin(a)*d)
        p.rod(fork,tip,.062,'826449',.028,6)
        p.oval(tip.x,tip.y+.43,tip.z,.78+rand()*.43,.54+rand()*.28,spread,
          k%3===0?'a1a857':kit.foliage,8,4,.33,rand)
      }
      yield
    }
    for(let i=0;i<9;i++){
      const x=bed.x+(rand()-.5)*(bed.w-.8),z=bed.z+(rand()-.5)*(bed.d-.65)
      p.oval(x,bed.high+.08,z,.27+rand()*.21,.19,.3,i%2?'a49d55':'727f4d',7,3,.27,rand)
    }
    yield
    if(index===1){
      // The fixed planter footprint keeps this fixture clear of the pedestrian line.
      const x=bed.x-bed.w/2+.48,z=bed.z-.88
      for(const offset of [-.86,.86])p.box(x,1.38,z+offset,.18,1.56,.15,'766854')
      p.box(x,2.05,z,.17,.93,2.12,'947458')
      p.box(x-.101,2.09,z,.05,.74,1.91,civic?'536966':'71805c')
      if(civic){
        // Hand-painted notice cards and pin rails use the same mesh as the planting.
        for(const [offset,y,w,h,tone] of [
          [-.58,2.14,.46,.51,'d4bd92'],[.04,2.23,.55,.36,'c3a080'],[.59,1.99,.35,.31,'e0ca9f']
        ] as const){
          p.box(x-.132,y,z+offset,.015,h,w,tone)
          p.box(x-.143,y+.053,z+offset,.008,.027,w*.66,'83765e')
          p.box(x-.143,y-.042,z+offset,.008,.022,w*.52,'9c8363')
        }
      }else{
        // Slatted windbreak and low flowers close the view into the garden bed.
        for(let i=0;i<10;i++)p.box(x-.142,2.09,z+(i-4.5)*.18,.07,.75,.063,'bd9871')
        for(let i=0;i<5;i++)p.oval(x-.22,bed.high+.26,z+(i-2)*.38,.15,.15,.16,'a2786c',6,3)
      }
    }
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
  const rng=seeded(785)
  for(const x of [85.37,92.48])for(let i=0;i<20;i++){
    const z=66+rng()*12,offset=rng()*.62
    pavingRect(walk,x+offset,x+offset+.08,z,z+.17,i%3?'a58d5c':'b49871',.017)
  }
  walk.mesh('Planted edge · garden passage',s.street).parent=root
}

function* parkingWalk(s:Studio,root:TransformNode,kit:LaneKit){
  const walk=new Paint()
  bandedWalk(walk,82,103.6,85,106.5)
  for(const x of [85.8,91.9,100.1])
    pavingRect(walk,x,x+.22,84.3,106.3,'8d7965',.012)
  for(let row=0;row<9;row++){
    const z=86+row*2.2
    for(const x of [83,87.2,92.5,97.4])pavingRect(walk,x,x+1.35,z,z+1.83,
      row%2?'bdab91':'b29e84')
  }
  for(const z of [89,97,105,113,121,129])
    pavingRect(walk,118.4,122.8,z,z+.105,'cbbda3')
  walk.mesh('Street A · paving and parking bays',s.street).parent=root
  yield

  const facade=new Paint()
  facade.box(78.15,2.35,99,5.4,4.7,17,'a47e64')
  facade.box(77.64,3.68,103.2,4.08,7.36,4.2,'a17862')
  facade.box(80.73,4.57,99,.33,.22,17.25,stoneEdge)
  for(const [z,width,color] of [[93,3.08,'645c58'],[97.4,3.7,kit.trim],[102.7,4.25,'7d6354']] as const){
    facade.box(80.86,1.48,z,.29,2.78,width,color)
    facade.box(80.95,3.25,z,.41,.17,width+.2,stoneEdge)
    for(let i=0;i<5;i++)facade.box(81.013,1.5,z+(i-2)*width*.16,.055,2.43,.075,'b19476')
  }
  paintedBatch(s,root,facade,'Street A · maintenance frontage and stair tower',true)
  yield
  panel(s,root,80.90,3.62,97.3,3.16,.49,'STREET A',kit.trim,'fff0cd',-Math.PI/2)
}

function* parkingRoadDetail(s:Studio,root:TransformNode,far:boolean){
  const paint=new Paint()
  const first=far?108:87.5,last=far?129.7:107
  for(let z=first;z<last-1.7;z+=4.5)
    pavingRect(paint,112.35,112.47,z,z+1.6,'d8c4a0')
  for(const x of [105.68,122.23])
    pavingRect(paint,x,x+.10,first,last,'c5b290')
  if(far){
    for(let i=0;i<9;i++)pavingRect(paint,106.3+i*1.63,107.08+i*1.63,126.68,127.04,'c9b18b')
  }else{
    for(let i=0;i<7;i++)pavingRect(paint,106.1+i*1.37,106.89+i*1.37,96.19,97.53,'d3c1a0')
  }
  paint.mesh(far?'Parking access · turn stripes':'Parking access · crossing',s.street).parent=root
  yield
  const verge=new Paint()
  for(const z of far?[129.5,130.5]:[86.7,93.7,100.2]){
    verge.box(104.52,.51,z,.16,1.02,.19,'526064')
    verge.box(104.52,.84,z,.171,.15,.201,'d3b97c')
  }
  paintedBatch(s,root,verge,'Parking access · bollards',true)
}

export function sector17Parts(s:Studio,root:TransformNode,id:string,kit:LaneKit){
  switch(id){
    case 'jagat-approach':return cinema(s,root,kit)
    case 'commercial-block':return commercial(s,root,kit)
    case 'chowk':return plaza(s,root,kit)
    case 'planted-edge':return planting(s,root,kit)
    case 'parking-walk':return parkingWalk(s,root,kit)
    case 'parking-access':return parkingRoadDetail(s,root,false)
    case 'parking-turn':return parkingRoadDetail(s,root,true)
    default:throw new Error('Unknown Sector 17 cell '+id)
  }
}
