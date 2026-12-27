import {ImportMeshAsync} from '@babylonjs/core/Loading/sceneLoader'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import {PointLight} from '@babylonjs/core/Lights/pointLight'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Paint,v,col,Color3,seeded} from '../render/geometry'
import type {Studio} from '../render/light'
import {shops} from './layout'

export function panel(s:Studio,parent:TransformNode,x:number,y:number,z:number,w:number,h:number,text:string,bg:string,fg='fff0cd',angle=0){
  const mat=new StandardMaterial(text,s.scene)
  const width=768,height=Math.max(80,Math.round(width*h/w))
  const tex=new DynamicTexture(text,{width,height},s.scene,true)
  const g=tex.getContext() as CanvasRenderingContext2D
  g.fillStyle='#'+bg;g.fillRect(0,0,width,height);g.strokeStyle='#'+fg;g.fillStyle='#'+fg
  g.lineWidth=height*.018;g.strokeRect(7,6,width-14,height-12)
  g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+height*.66+'px Georgia, serif'
  g.fillText(text,width/2,height*.53,width*.9)
  tex.update()
  mat.emissiveTexture=tex;mat.disableLighting=true
  const m=new Paint()
  m.face([v(-w/2,-h/2,0),v(w/2,-h/2,0),v(w/2,h/2,0),v(-w/2,h/2,0)],'ffffff',v(0,0,-1))
  m.uv=[0,0,1,0,1,1,0,1]
  const sign=m.mesh(text,mat);sign.parent=parent;sign.position.set(x,y,z);sign.rotation.y=angle
  sign.onDisposeObservable.addOnce(()=>{mat.dispose();tex.dispose()})
}

async function photoStudio(s:Studio,root:TransformNode,p:Paint,glow:Paint){
  const result=await ImportMeshAsync('/models/shopfront.glb',s.scene)
  const front=result.meshes[0]
  // glTF -> Babylon handedness, turn the outward face to local -Z.
  front.parent=root
  front.rotationQuaternion=null;front.rotation.y=0
  for(const m of result.meshes.slice(1))s.cast(m)
  panel(s,root,0,3,-.367,7.1,.64,'N O O R    ✦    P H O T O','145354')
  panel(s,root,-2.45,1.45,-.08,1.45,.54,'FILM   •   35 mm','9d3825')
  panel(s,root,0,1.96,5.94,3.8,.72,'Noor Photo Studio','a43d27')
  const wood='784333'
  p.box(0,.045,3,8,.09,6,'c39267')
  p.box(0,1.7,6.1,8,3.4,.24,'e6b574')
  p.box(0,3.36,3,8,.16,6,'a76b45')
  p.box(2.47,1.35,0,2.36,2.7,.12,'294553')
  for(let i=0;i<3;i++)p.box(1.42+i*.73,1.35,-.1,.055,2.7,.12,wood)
  for(let i=0;i<15;i++)p.box(-3.5+i*.5,.092,3,.016,.003,6,'90674c')
  for(const side of [-1,1]){
    p.box(3.91*side,1.7,3,.18,3.4,6,'af704a')
    p.box(3.78*side,1.25,3,.16,2.5,4.9,'633728')
    for(let i=0;i<5;i++){
      p.box(3.43*side,.36+i*.45,3,.89,.07,5,'d09964')
      for(let j=0;j<11;j++){
        p.box(3.2*side,.57+i*.45,.85+j*.43,.27,.34,.32,['e1a346','c45a3c','619698','eee1c0'][(i+j)%4])
        p.box(3.06*side,.59+i*.45,.85+j*.43,.019,.09,.24,'f5dfac')
      }
    }
    p.rod(v(side*1.8,3.32,3),v(side*1.8,2.57,3),.02,wood)
    p.rod(v(side*1.8,2.55,3),v(side*1.8,2.77,3),.31,'304646',.05)
    glow.oval(side*1.8,2.54,3,.17,.1,.17,'fff3a9')
  }
  p.box(0,.56,4.8,5.5,1,.8,wood)
  for(let i=0;i<13;i++)p.box(-2.55+i*.42,.6,4.39,.055,.93,.07,'bc7345')
  p.box(0,1.08,4.78,5.62,.1,.98,'edbf82')
  p.box(1.8,1.31,4.75,.65,.38,.31,'293741')
  p.box(-1.32,1.31,4.66,.39,.36,.3,'9c6e48')
  p.box(-1.32,1.36,4.5,.26,.107,.04,'ffdfa2')
  p.box(.79,1.32,4.4,.52,.36,.056,'f7c970',.13)
  p.box(.79,1.32,4.362,.079,.36,.016,'b53e2d',.13)
  p.box(.79,1.15,4.4,.56,.035,.26,'72452b')
  glow.rod(v(.79,1.32,4.35),v(.79,1.32,4.316),.046,'ffde90')
  panel(s,root,0,.76,4.33,1.85,.39,'COLLECTIONS','134043')
  const bulb=new PointLight('darkroom',v(0,2.5,2.9),s.scene)
  bulb.parent=root;bulb.diffuse=col('ffac55');bulb.intensity=.85;bulb.range=5
  // A projecting sign readable from along the footway.
  p.box(-3.52,3.65,-1.03,.12,1.09,1.65,'632e2c')
  panel(s,root,-3.52,3.65,-1.86,1.04,1.09,'35','ae3924')
  panel(s,root,-3.59,3.65,-1.05,1.59,.96,'PHOTO','ae3924', 'ffedb9',Math.PI/2)
}

const tones=['d4a270','c4754e','ddbb81','9aaf96','d3965e','be8169','ecc583']
const names=['NOOR','KAPOOR BOOKS','GULMOHAR','MOTORS','BAKERY','CYCLE WORKS','CHAI   &   CO.','SECTOR   PRESS','THE ARCADE','SILKS','POST']
const trim=['176767','8d3430','14595b','385366','86452d','50544a','b44228']
export function* facadeSteps(s:Studio,side:number,index:number,parent?:TransformNode):Generator<void|Promise<void>,TransformNode>{
  const z=shops[index],seed=index+(side<0?0:4),rand=seeded(593+seed*71)
  const root=new TransformNode('arcade '+side+' · '+z,s.scene)
  if(parent)root.parent=parent
  root.position.set(10*side,.16,z);root.rotation.y=side*Math.PI/2
  const p=new Paint(),glow=new Paint(),hero=side<0&&index===0,clock=side<0&&z===60
  const wall=tones[seed%7],accent=trim[seed%7],edge='ffdc9a',iron='3f4141'
  const width=index===0?8:index===1?10:index===2?8:index===3?10.1:11.2
  const floors=1+seed%3,H=3.5+floors*2.98
  p.box(0,(H+3.47)/2,4.4,width,H-3.47,8.8,wall)
  for(let i=0;i<=floors;i++){
    const y=3.54+i*2.98
    p.box(0,y,3.9,width+.16,.21,9.4,edge)
    p.box(0,y-.16,-.27,width,.13,.6,'92583d')
    if(i===floors)break
    for(const x of [-width*.33,0,width*.33]){
      p.box(x,y+1.53,-.07,width*.27,2,.18,'653e34')
      for(let j=0;j<3;j++){
        const X=x+(j-1)*width*.081
        const m=(seed+j+i)%5===0?glow:p
        m.box(X,y+1.55,-.18,width*.074,1.71,.06,m===p?'385361':'eca65e')
        if(seed%3!==0)p.box(X,y+1.38,-.24,width*.083,.07,.14,'a57455')
      }
      p.box(x,y+2.58,-.35,width*.29,.14,.79,'e2af76')
      if(seed%3===0){
        for(let j=-2;j<=2;j++)p.box(x+j*.55,y+1.48,-.42,.103,2.1,.72,'ebbc82')
      }else if(seed%3===1){
        p.box(x,y+.93,-.75,width*.3,.07,.1,iron)
        for(let j=-5;j<=5;j++)p.box(x+j*.25,y+.51,-.75,.034,.82,.045,iron)
        p.box(x+.4,y+.32,-.52,.55,.37,.5,'9b4833')
        p.oval(x+.4,y+.58,-.52,.46,.28,.37,'578042',7,4,.3,rand)
      }else{
        p.box(x+.6,y+.64,-.48,.79,.5,.49,'bba788')
        for(let k=0;k<4;k++)p.box(x+.5,y+.51+k*.08,-.736,.46,.03,.01,'584e48')
      }
    }
    yield
  }
  p.box(0,H+.32,0,width,.52,.24,wall)
  p.box(0,H+.58,0,width+.14,.08,.34,edge)
  p.rod(v(2,H,2),v(2,H+1.56,2),.76,iron,.78,12)
  for(let j=0;j<4;j++)p.rod(v(2,H+j*.45,2),v(2,H+j*.45+.06,2),.8,'272f35',.8,12)
  p.rod(v(-2,H,1),v(-2,H+2.3,1),.036,iron)
  for(let i=0;i<3;i++)p.box(-2,H+1.6+i*.26,1,1.2,.025,.025,iron)
  if(hero)yield photoStudio(s,root,p,glow)
  else{
    p.box(0,1.76,4.6,width,3.5,8.85,wall)
    for(const sign of [-1,1]){
      const x=width*.235*sign
      p.box(x,1.27,.06,width*.429,2.55,.3,accent)
      if((sign+seed)%3===0)for(let i=0;i<22;i++)p.box(x,.09+i*.11,-.12,width*.425,.033,.05,'827467')
      else for(let j=-1;j<=1;j++){
        p.box(x+j*1.22,1.43,-.115,1.11,1.87,.08,'253c43')
        for(let k=0;k<3;k++)p.box(x+j*1.22,.69+k*.44,-.18,.92,.12,.05,['b18051','af543d','d8ae6e'][k])
      }
    }
    for(const t of [-.47,0,.47]){
      p.box(width*t,1.76,-.09,.42,3.5,.65,wall)
      p.box(width*t,.31,-.1,.49,.62,.7,'875940')
    }
    p.box(0,2.99,-.25,width*.89,.76,.33,accent)
    const text=side<0?names[index]:['RAVI RADIO','FABRICS','OPTICALS','PAPER HOUSE','TIER 17','BINDERY','SAHNI TEA','STATIONERS','MUSIC','DESIGN','KIRANA'][index]
    yield
    panel(s,root,0,2.99,-.43,width*.84,.68,text,accent)
    if(seed%2)for(let j=0;j<15;j++){
      const x=(j-7)*width*.058
      const c=j%2?'f6d9a3':accent
      p.box(x,2.52,-.7,width*.058,.055,1.4,c,-.2)
      p.box(x,2.27,-1.37,width*.058,.21,.06,c)
    }
    if(clock){
      p.rod(v(0,5.54,-.4),v(0,5.54,-1),1.45,'493d35',1.45,32)
      glow.rod(v(0,5.54,-1),v(0,5.54,-1.03),1.3,'ffe6a9',1.3,32)
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6
        p.rod(v(Math.sin(a),5.54+Math.cos(a),-1.05),v(1.21*Math.sin(a),5.54+1.21*Math.cos(a),-1.05),.046,iron)
      }
      p.rod(v(0,5.54,-1.07),v(-.05,4.9,-1.07),.082,iron)
      p.rod(v(0,5.54,-1.07),v(.84,6,-1.07),.052,iron)
    }
  }
  yield
  for(let i=0;i<42;i++){
    const x=(rand()-.5)*width,y=3.89+rand()*(H-4)
    p.box(x,y,-.012,.09+rand()*.25,.023+rand()*.08,.03,i%2?'ae714e':'ecb37a')
  }
  if(!hero){
    // Different displays at pedestrian eye level, kept inside the facade collision margin.
    if(index===1&&side<0){
      for(let row=0;row<4;row++){
        for(let i=0;i<26;i++){
          const x=.42+i*.15,height=.21+rand()*.18,y=.5+row*.45
          p.box(x,y+height/2,-.255,.13,height,.17,['f3b751','9a4f38','d37c58','5f999c','eee1af'][Math.floor(rand()*5)])
          p.box(x,y+.12,-.35,.11,.027,.01,'f2cc8f')
        }
        p.box(2.3,.46+row*.45,-.256,4.12,.06,.25,'824734')
        yield
      }
      panel(s,root,-2.4,1.53,-.24,1.6,.77,'USED BOOKS','e5bc6a','59342c')
    }else if(seed%3===0){
      panel(s,root,2.1,1.65,-.22,1.22,.73,'OPEN','16645c')
    }
    const x=seed%2===0?-width*.455:width*.455
    p.rod(v(x,0,-.36),v(x,.52,-.36),.19,'a9482a',.3,9)
    p.rod(v(x,.46,-.36),v(x,.53,-.36),.32,'d38749',.32,9)
    for(let i=0;i<14;i++){
      const a=i*2.4,h=.76+rand()*.53
      const tip=v(x+Math.cos(a)*.34,h,-.36+Math.sin(a)*.32)
      p.rod(v(x,.45,-.36),tip,.053,i%2?'70812c':'526234',.017,5)
      if(i%3===0)p.oval(tip.x,tip.y,tip.z,.12,.103,.13,seed%2?'de5641':'eeab25',7,4,.3,rand)
    }
  }
  yield
  const main=p.mesh('plaster',s.paint);main.parent=root;s.cast(main)
  yield
  if(glow.pos.length)glow.mesh('warm glass',s.lit).parent=root
  return root
}

export async function facade(s:Studio,side:number,index:number){
  const tasks=facadeSteps(s,side,index)
  for(;;){
    const task=tasks.next()
    if(task.done)return task.value
    if(task.value)await task.value
  }
}
