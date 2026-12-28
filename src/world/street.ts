import {lamps,scooters,trees,ground,shops,benches} from './layout'
import {Paint,v,seeded,col} from '../render/geometry'
import {Studio} from '../render/light'
import {facade,facadeSteps} from './shops'
import {WorldStream,type CellContent} from './cells'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {makeLaneBase,laneParts} from './service-lane'
import {setLaneCollision,type Point} from './layout'
import {PointLight} from '@babylonjs/core/Lights/pointLight'
import {potholes} from '../render/monsoon'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {makeSector17Base,sector17Parts} from './sector17-art'

const metal='354043',cream='ffe6b5',rubber='242531'
const rand=seeded(811)

// Trunk forks, grouped leaf masses and a few sunlit tips for an uneven crown.
function tree(p:Paint,x:number,z:number){
  const h=3.2+rand()*1.7
  const base=v(x,.15,z),fork=v(x+.22,h*.66,z+.22)
  p.rod(base,fork,.27,'704937',.165,8)
  p.rod(base,v(x+.08,1.06,z+.09),.285,'dbc8a0',.242,8)
  p.rod(v(x+.04,.68,z+.05),v(x+.07,.84,z+.069),.27,'a74428',.26,8)
  for(let j=0;j<6;j++){
    const a=j*2.4,b=j===0?.3:1+rand()*1.45
    const pos=v(x+b*Math.cos(a),h+rand()*1.36,z+b*Math.sin(a)),joint=fork.add(pos.subtract(fork).scale(.55))
    joint.y+=.3
    p.rod(fork,joint,.115,'72513a',.084)
    p.rod(joint,pos,.088,'72513a',.044)
    const C=['496642','667a32','6c893a','88983f','a8b441']
    p.oval(pos.x,pos.y+.5,pos.z,1.74,1.32,1.7,C[j%3],9,5,.48,rand)
    for(let k=0;k<4;k++){
      p.oval(pos.x+rand()*2.7-1.35,pos.y+rand()*1.25+.66,pos.z+rand()*2.8-1.4,1.19,.79,1.17,C[1+(k+j)%4],7,4,.48,rand)
    }
  }
  p.box(x,.2,z,1.35,.09,1.41,'79634b')
  for(let i=0;i<13;i++){
    const X=x+rand()-.5,Z=z+rand()-.5
    p.rod(v(X,.21,Z),v(X+(rand()-.5)*.37,.39+rand()*.2,Z+.12),.091,'69813b',.006,5)
  }
}
function scooter(p:Paint,x:number,z:number,color:string){
  for(const dir of [-1,1]){
    const Z=z+.55*dir
    p.rod(v(x-.106,.44,Z),v(x+.106,.44,Z),.265,rubber,.265,14)
    p.rod(v(x-.117,.44,Z),v(x+.117,.44,Z),.174,'c9c5ac',.174,12)
    p.rod(v(x-.127,.44,Z),v(x+.127,.44,Z),.081,metal)
  }
  p.box(x,.48,z,.44,.1,1.15,metal)
  p.oval(x,.69,z-.38,.32,.27,.51,color)
  p.oval(x,.94,z-.37,.31,.093,.48,rubber)
  if(color==='ffb516'){
    p.box(x,1.036,z-.41,.19,.015,.27,'fff3c9')
    for(let j=0;j<4;j++)p.box(x,1.045,z-.48+j*.034,.124,.004,.008,'644636')
  }
  p.oval(x,.68,z+.57,.2,.081,.35,color)
  p.box(x,.84,z+.38,.5,.61,.113,color,-.22)
  p.rod(v(x,.88,z+.38),v(x,1.31,z+.29),.083,metal)
  p.rod(v(x-.39,1.26,z+.31),v(x+.39,1.26,z+.31),.034,rubber)
  p.oval(x,1.26,z+.31,.26,.13,.15,color)
  p.oval(x,1.26,z+.42,.133,.105,.054,cream)
  p.box(x,.73,z-.87,.21,.083,.028,'cc4832')
  p.box(x,.62,z-.867,.25,.094,.024,cream)
  for(const d of [-1,1]){
    p.rod(v(x+.2*d,1.28,z+.31),v(x+.33*d,1.51,z+.31),.013,metal)
    p.oval(x+.33*d,1.51,z+.31,.079,.057,.034,'b6d7d4')
  }
}

function stall(p:Paint){
  p.box(9,.87,39,1.34,.91,2.69,'ba4929')
  p.box(9,1.35,39,1.55,.097,2.89,'f9bb58')
  for(const a of [-1,1])for(const b of [-1,1]){
    const z=39+b*1.22,x=9+a*.62
    p.rod(v(x,.45,z),v(x,2.64,z),.049,'66432d')
    p.rod(v(x-.07,.48,z),v(x+.07,.48,z),.31,metal)
    p.rod(v(x-.08,.48,z),v(x+.08,.48,z),.21,'b39d77')
  }
  for(let j=0;j<11;j++){
    const z=37.46+j*.31,c=j%2?'dc6734':'ffe5a0'
    p.box(9,2.65,z,2.28,.095,.309,c)
    p.box(7.9,2.5,z,.07,.26,.309,c)
    p.rod(v(8.4,1.39,z*.7+11.64),v(8.4,1.55,z*.7+11.64),.052,'c08a5b',.074)
  }
  p.oval(8.7,1.64,38.5,.27,.25,.27,'c5ceba')
  p.rod(v(8.7,1.63,38.5),v(8.34,1.9,38.54),.089,metal,.04)
  p.rod(v(8.7,1.85,38.5),v(8.7,1.94,38.5),.173,metal,.05)
}
function signal(p:Paint,x:number,z:number){
  p.rod(v(x,0,z),v(x,3.85,z),.083,metal)
  p.box(x,3.23,z,.49,1.32,.4,'252b33')
  for(let i=0;i<3;i++)for(const d of [-1,1]){
    p.box(x,3.78-i*.39,z+.18*d,.45,.06,.43,metal)
    p.oval(x,3.61-i*.39,z+.211*d,.154,.148,.04,'493b3a')
  }
}

export async function street(s:Studio){
  const p=new Paint(),stones=new Paint(),glow=new Paint(),road=new Paint()
  const posts:PointLight[]=[]
  road.box(0,-.105,25,9.6,.21,215,'585966')
  road.box(-10.5,-.107,26,109,.21,11,'585966')
  stones.box(12,-.3,23,224,.27,250,'698345')
  for(let z=-52;z<102;z+=5)if(z<17||z>32)stones.box(0,.009,z,.093,.013,2.32,'e9cf8a')
  for(let i=0;i<320;i++){
    const x=rand()*9-4.5,z=rand()*130-40
    road.box(x,.004,z,.04+rand()*.43,.005,.029+rand()*.36,i%2?'605f65':'494d59')
  }
  const sectorLights=[[56.9,3.05,32.8],[80.1,2.92,46.8]].map(([x,y,z])=>{
    const light=new PointLight('Sector 17 arcade light',v(x,y,z),s.scene)
    light.diffuse=col('edb777');light.range=8;light.intensity=.48;light.setEnabled(false)
    return light
  })
  for(const z of [19,33])for(let j=-5;j<=5;j++)stones.box(j*.85,.014,z,.44,.017,2.21,'f6e1c2')
  for(const side of [-1,1]){
    for(const z of [20.3,31.7])signal(p,5.2*side,z)
    for(let j=-26;j<58;j++){
      const z=j*1.6+.8
      if(Math.abs(z-26)<5.5)continue
      const y=ground({x:6,z})
      for(let k=0;k<4;k++){
        stones.box((5.46+1.39*k)*side,y-.11,z,1.38,.22,1.585,['cda882','dbb691','d9b690','d2ad84','d7b590'][Math.floor(rand()*5)])
      }
      for(let i=0;i<2;i++)stones.box(4.79*side,y-.1,z-.4+i*.8,.22,.217,.787,i?'d5bf98':'6d6055')
      for(let i=0;i<6;i++){
        const x=(4.91+rand()*3.6)*side,Z=z+rand()*1.45-.7
        stones.oval(x,y+.011,Z,.028+rand()*.044,.008,.052,i%2?'af7c3e':'9c823e',5,2)
      }
    }
    for(const z of trees){
      const f=new Paint()
      tree(f,5.55*side,z)
      const m=f.mesh('gulmohar',s.paint);s.cast(m)
    }
    for(const z of lamps){
      const x=5.1*side
      p.rod(v(x,.14,z),v(x,5,z),.096,metal,.046)
      p.rod(v(x,4.25,z),v(x-side*1.18,4.96,z),.053,metal)
      p.box(x-side*1.18,4.99,z,.84,.123,.36,metal)
      glow.box(x-side*1.18,4.9,z,.77,.064,.295,'ffdf84')
      for(let i=0;i<5;i++)p.rod(v(x,1.14+.17*i,z),v(x,1.31+.17*i,z),.099,i%2?'f7b84c':metal)
      const light=new PointLight('street lamp',v(x-side*1.19,4.74,z),s.scene)
      light.diffuse=col('ffab52');light.range=11;light.setEnabled(false);posts.push(light)
    }
    for(let j=0;j<lamps.length-1;j++)for(let k=0;k<2;k++){
      const a=lamps[j],b=lamps[j+1]
      const at=(i:number)=>v(side*5.1,4.89-.24*k-Math.sin(i*Math.PI/10)*(.63+k*.39),a+(b-a)*i/10)
      for(let i=0;i<10;i++)p.rod(at(i),at(i+1),.016,metal,.016,4)
    }
    for(let j=0;j<7;j++){
      const x=side*(16+j*5)
      p.box(x,4,16,5,8+rand()*8,9,'ad7754')
      p.box(x,4,37,5,9+rand()*8,10,'dbb07c')
      p.oval(x,4.4,31,3.3,3,3.4,'677f43',8,5,.32,rand)
    }
  }
  for(const z of benches){
    for(const k of [-1,1])p.box(5.82,.44,z+k*.94,.65,.56,.095,metal)
    for(let k=0;k<4;k++){
      p.box(5.5+k*.16,.71,z,.145,.097,2.35,'9f5936')
      p.box(6.06,.79+k*.14,z,.097,.11,2.35,'975338')
    }
  }
  for(const [i,[x,z]] of scooters.entries())scooter(p,x,z,['35a49b','a03827','9e4239','ffb516','428ca4','bd6744'][i])
  for(const z of [-38.5,86.5]){
    p.box(0,.94,z,21,.23,.15,'ca642a')
    for(let i=-10;i<=10;i+=2)p.box(i,.58,z,.14,1.16,.17,metal)
    for(let i=-2;i<=2;i++){
      p.box(i*5,4,z+Math.sign(z)*8,5,9+rand()*5,9,'cb895e')
      p.oval(i*5,5,z+Math.sign(z)*4,3.9,3,3,'687839',9,5,.6,rand)
    }
  }
  stall(p)
  potholes(road)
  s.cast(p.mesh('street furniture',s.paint))
  stones.mesh('pavement',s.paint);road.mesh('road',s.street);glow.mesh('lanterns',s.lit)
  const lights:Mesh[]=[]
  for(let i=0;i<3;i++){
    const batch=new Paint()
    for(const x of [-5.2,5.2])for(const z of [20.3,31.7])for(const d of [-1,1])
      batch.oval(x,3.61-i*.39,z+.24*d,.144,.14,.041,['ff3420','ffbf1a','30ff87'][i])
    lights.push(batch.mesh('signal '+i,s.lit))
  }
  const proxies=new Paint()
  for(const sign of [-1,1])for(const z of shops){
    if(z===8&&sign===-1)continue
    proxies.box(sign*15,3.6,z,6,7.2,8,'b38764')
  }
  proxies.mesh('distant facades',s.paint)
  // The quest interior stays available during travel, retries and reloads.
  const laneProxies=makeLaneBase(s)
  makeSector17Base(s)
  const cells=new WorldStream((spec,manifest,kit):CellContent=>{
    if(spec.kind!=='frontage'&&!kit)throw new Error('Missing cell palette for '+spec.id)
    const root=new TransformNode('stream · '+spec.id,s.scene)
    root.setEnabled(false)
    function* staged(){
      if(spec.kind==='sector17'&&kit){
        yield* sector17Parts(s,root,spec.id,kit)
      }else if(kit){
        for(const part of laneParts(s,root,spec.id,kit))yield part()
      }else{
        for(const index of manifest.facades)for(const side of [-1,1]){
          if(side<0&&index===0)continue
          yield* facadeSteps(s,side,index,root)
        }
      }
    }
    let meshes:ReturnType<TransformNode['getChildMeshes']>|undefined
    let readyCount=0
    return {
      steps:staged(),
      ready(deadline){
        const until=Math.min(deadline,performance.now()+.7)
        meshes??=root.getChildMeshes()
        while(readyCount<meshes.length&&performance.now()<until){
          if(!meshes[readyCount].isReady(true))return false
          readyCount++
        }
        return readyCount===meshes.length
      },
      active(enabled){
        root.setEnabled(enabled)
        if(spec.kind==='lane'){
          setLaneCollision(spec.id,enabled)
          laneProxies.get(spec.id)!.setEnabled(!enabled)
        }
      },
      drawn:()=>meshes?.some(mesh=>s.scene.getActiveMeshes().contains(mesh))??false,
      dispose:()=>root.dispose()
    }
  })
  await facade(s,-1,0)
  return {cells,update(time:number,point:Point,velocity:Point,look:Point,airborne:boolean){
    cells.update({point,velocity,look,airborne})
    lights.forEach((m,i)=>m.setEnabled(i===(time%16<7?2:time%16<9?1:0)))
    for(const lamp of posts)lamp.setEnabled(s.night&&Math.abs(lamp.position.z-point.z)<15)
    for(const lamp of sectorLights){
      const {x,z}=lamp.position
      lamp.setEnabled(s.night&&Math.hypot(x-point.x,z-point.z)<16)
    }
  }}
}
