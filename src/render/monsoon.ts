import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3,col,Paint,seeded,v} from './geometry'
import type {Studio} from './light'
import {openToRain,waterLevel,poolSize} from '../world/weather'
import {lane} from '../world/cell-map'
import type {Point} from '../world/layout'

const streetPits=[[-3.23,1],[2.95,14],[2.95,38],[2.95,61]]
const sectorPits=[[60.2,23.8],[93,54.8],[100.4,102.3]]
export function potholes(road:Paint){
  const rng=seeded(210)
  for(const [x,z] of streetPits){
    road.oval(x,.014,z,.71,.021,.59,'867060',12,3,.23,rng)
    road.oval(x,.035,z,.58,.012,.49,'393744',12,3,.2,rng)
  }
}

function standingWater(s:Studio){
  const mat=new StandardMaterial('rainwater',s.scene)
  mat.specularColor=col('c3d9e9')
  mat.specularPower=54
  const glints=new StandardMaterial('ring reflections',s.scene)
  glints.disableLighting=true
  glints.emissiveColor=col('cfeafa')
  glints.backFaceCulling=false
  const rng=seeded(241)
  const pools=[...streetPits,...sectorPits].map(([x,z],i)=>{
    const pool=new Paint()
    for(let k=0;k<44;k++){
      const edge=(j:number)=>{
        const a=j*Math.PI/22
        const r=1+.12*Math.sin(3*a+i)+.08*Math.cos(7*a+i)+.035*Math.cos(11*a)
        return v(Math.sin(a)*1.26*r,0,Math.cos(a)*1.79*r)
      }
      const a=edge(k),b=edge(k+1)
      const mid=a.scale(.92),next=b.scale(.92)
      pool.face([v(0,0,0),mid,next],'7999aa',v(0,1,0))
      pool.face([mid,next,b,a],'536d79',v(0,1,0))
      if(k%8<4)pool.face([mid,next,next.scale(.987),mid.scale(.987)],'a0c1c7',v(0,1,0))
    }
    const surface=pool.mesh('pool '+i,mat)
    surface.position.set(x,.051,z)
    const rings=[]
    const ringsPerPool=i<streetPits.length?3:1
    for(let j=0;j<ringsPerPool;j++){
      const p=new Paint()
      const pt=(k:number,r:number)=>v(Math.cos(k*Math.PI/9)*r,0,Math.sin(k*Math.PI/9)*r)
      for(let k=0;k<18;k++){
        if(k===7||k===12)continue
        p.face([pt(k,1),pt(k+1,1),pt(k+1,.938),pt(k,.938)],'eef7ff',v(0,1,0))
      }
      const m=p.mesh('ripple',glints)
      m.parent=surface
      m.position.set(rng()-.5,.006,rng()-.5)
      rings.push(m)
    }
    return {surface,rings}
  })
  return (level:number,t:number,p:Point)=>{
    mat.emissiveColor.set(.044,.074,.096).scaleInPlace(s.night?.5:1.35)
    for(const [i,{surface,rings}] of pools.entries()){
      const nearby=i<streetPits.length||Math.hypot(surface.position.x-p.x,surface.position.z-p.z)<36
      const radius=nearby?poolSize(level,i):0
      surface.setEnabled(radius>.001)
      if(radius<=.001)continue
      surface.scaling.set(radius,1,radius)
      surface.position.y=.049+radius*.018
      for(const [k,ring] of rings.entries()){
        const f=(t*1.54+i*.18+k*.37)%1
        ring.setEnabled(s.wet)
        ring.scaling.set(.035+f*.206,1,.025+f*.174)
        ring.visibility=.7*(1-f)
      }
    }
  }
}

function shower(s:Studio,low:boolean){
  const mesh=new Mesh('rain over open ground',s.scene)
  const m=new StandardMaterial('rain streak',s.scene)
  m.disableLighting=true;m.emissiveColor=Color3.White();m.backFaceCulling=false
  m.alpha=.46;m.disableDepthWrite=true
  mesh.material=m;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true
  const rng=seeded(742)
  const n=low?1260:2860
  const points=new Float32Array(n*12),colors=new Float32Array(n*16)
  const indices=new Uint16Array(n*6)
  const drops=Array.from({length:n},(_,i)=>{
    const a=4*i
    indices.set([a,a+1,a+2,a+2,a+1,a+3],i*6)
    for(let k=0;k<4;k++)colors.set([1,1,1,k<2?.08:.99],i*16+4*k)
    return {x:rng()*23-11.5,offset:rng()*31,h:rng()*11,rate:10.6+rng()*6}
  })
  mesh.hasVertexAlpha=true
  mesh.setVerticesData(VertexBuffer.PositionKind,points,true)
  mesh.setVerticesData(VertexBuffer.ColorKind,colors)
  mesh.setIndices(indices)
  return (time:number,p:Point)=>{
    mesh.setEnabled(s.wet)
    if(!s.wet)return
    // Repeat the rain field around Meher. The resident shelter mask clips the drops.
    const cam=s.scene.activeCamera!,right=cam.getDirection(v(1,0,0))
    const start=p.z-15.5
    m.alpha=s.night?.34:.47
    let i=0
    for(const drop of drops){
      const z=drop.offset+31*Math.ceil((start-drop.offset)/31)
      const y=11-((drop.h+time*drop.rate)%11)
      const wrapped=p.x>9?drop.x+23*Math.ceil((p.x-11.5-drop.x)/23):drop.x
      const x=wrapped+(y-5)*.084
      const h=drop.rate*.017
      if(!openToRain(x,z)||y<.48||(x>lane.x1&&!openToRain(x-.084*h,z)))continue
      const dist=(cam.position.x-x)**2+(cam.position.z-z)**2+(cam.position.y-y)**2
      if(dist<.53)continue
      const w=.004+Math.min(.008,dist*.000048)
      const dx=right.x*w,dz=right.z*w
      points[i++]=x-dx;points[i++]=y;points[i++]=z-dz
      points[i++]=x+dx;points[i++]=y;points[i++]=z+dz
      points[i++]=x-dx-.084*h;points[i++]=y-h;points[i++]=z-dz
      points[i++]=x+dx-.084*h;points[i++]=y-h;points[i++]=z+dz
    }
    points.fill(0,i)
    mesh.updateVerticesData(VertexBuffer.PositionKind,points)
  }
}

export function monsoon(s:Studio,low:boolean){
  const rain=shower(s,low),pools=standingWater(s)
  let level=0
  return (t:number,dt:number,p:Point)=>{
    level=waterLevel(level,s.wet,dt)
    pools(level,t,p)
    rain(t,p)
    return level
  }
}
