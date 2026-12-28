import {ImportMeshAsync} from '@babylonjs/core/Loading/sceneLoader'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Quaternion} from '@babylonjs/core/Maths/math.vector'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import type {Studio} from '../render/light'
import {Paint,v,Color3} from '../render/geometry'
import type {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import {clamp,distance,ground,type Body} from '../world/layout'
import {crowdState,type Pedestrian} from './crowd'
import {footPath,legPose,mix,WALK,SPRINT,type Motion} from './motion'
import type {Point} from '../world/layout'

const ink='272637'
function contactShadow(s:Studio,root:TransformNode){
  const texture=new DynamicTexture('contact falloff',64,s.scene,false)
  const g=texture.getContext() as CanvasRenderingContext2D
  const fill=g.createRadialGradient(32,32,0,32,32,32)
  fill.addColorStop(0,'rgba(30,14,29,.64)')
  fill.addColorStop(1,'rgba(30,14,29,0)')
  g.fillStyle=fill;g.fillRect(0,0,64,64);texture.update();texture.hasAlpha=true
  const material=new StandardMaterial('contact',s.scene)
  material.disableLighting=true;material.emissiveColor=new Color3(.09,.04,.09)
  material.diffuseTexture=texture;material.useAlphaFromDiffuseTexture=true
  material.alpha=.8
  const disk=new Paint()
  disk.face([v(-.37,0,-.33),v(.37,0,-.33),v(.37,0,.39),v(-.37,0,.39)],'271833',v(0,1,0))
  disk.uv=[0,0,1,0,1,1,0,1]
  const shadow=disk.mesh('contact',material)
  shadow.parent=root;shadow.receiveShadows=false
  return shadow
}
export async function student(s:Studio){
  // Use the same display-space palette as the street's StandardMaterials.
  const glb=await ImportMeshAsync('/models/meher.glb',s.scene,{pluginOptions:{gltf:{useSRGBBuffers:false}}})
  const root=new TransformNode('Meher',s.scene)
  const contact=contactShadow(s,root)
  glb.meshes[0].parent=root
  const nodes=Object.fromEntries(glb.transformNodes.map(n=>[n.name,n]))
  const material=new StandardMaterial('varsity cotton',s.scene)
  const source=glb.meshes[1].material as PBRMaterial
  material.diffuseTexture=source.albedoTexture
  material.diffuseColor=new Color3(.93,.93,.96)
  material.emissiveColor=new Color3(.18,.18,.19)
  material.specularColor=Color3.Black()
  material.backFaceCulling=false
  for(const m of glb.meshes.slice(1)){
    m.material=material;m.alwaysSelectAsActiveMesh=true;s.cast(m)
  }
  const turn=(key:string,x:number,y=0,z=0)=>{
    const node=nodes[key]
    Quaternion.RotationYawPitchRollToRef(y,x,z,node.rotationQuaternion??=Quaternion.Identity())
  }
  let phase=0,blend=0,run=0,air=0
  return {root,ride(p:Point,yaw:number,seat:number,steer:number){
    root.position.set(p.x-Math.sin(yaw)*.22,seat-.79,p.z-Math.cos(yaw)*.22)
    root.rotation.y=yaw
    contact.setEnabled(false)
    turn('hips',.10,0,steer*.10)
    turn('chest',.22,steer*.05)
    turn('head',-.16)
    turn('tail',.09)
    for(const suffix of ['.L','.R']){
      turn('thigh'+suffix,-1.23,0,suffix==='.L'?-.15:.15)
      turn('shin'+suffix,1.54)
      turn('foot'+suffix,-.26)
      turn('upper_arm'+suffix,-.72,steer*.18)
      turn('forearm'+suffix,-.51)
      turn('hand'+suffix,.04)
      turn('knuckles'+suffix,.79)
      turn('fingers'+suffix,.68)
    }
  },animate(p:Point,yaw:number,speed:number,dt:number,t:number,motion:Motion){
    contact.setEnabled(true)
    const ease=1-Math.exp(-dt*18)
    run=mix(run,clamp((speed-WALK)/(SPRINT-WALK),0,1),ease)
    blend=mix(blend,Math.min(1,speed/1.5),ease)
    air=mix(air,motion.grounded?0:1,1-Math.exp(-dt*28))
    const land=Math.sin(Math.PI*motion.landing/.17)
    const stride=mix(1.92,3.42,run)
    phase=(phase+dt*speed/stride*(1-air))%1
    const cycle=phase*Math.PI*2
    const bounce=blend*(1-air)*mix(-.054+.047*Math.cos(2*cycle),-.052-.047*Math.cos(2*cycle),run)-.088*land
    root.position.set(p.x,motion.y+.002+bounce,p.z)
    root.rotation.y=yaw
    contact.position.y=motion.floor+.022-root.position.y
    contact.visibility=1-Math.min(.75,(motion.y-motion.floor)*.8)
    const drive=Math.sin(cycle)*blend
    const falling=air*clamp(-motion.vy/4,0,1)
    const twist=drive*mix(.087,.155,run)*(1-air)
    const lean=.017+.12*run+.11*land
    turn('hips',lean,-twist,Math.cos(cycle)*.039*blend)
    turn('chest',.016+.167*run+.105*land,twist*1.95,Math.sin(t*2)*.012)
    turn('head',-.034-.23*run-.1*land,-twist*.78+Math.sin(t*.88)*.047)
    turn('tail',.37*run+.14*Math.sin(cycle*2-.8)*blend+.2*air-.13*land+.042*Math.sin(3*t),.30*drive,.09*Math.sin(t*2))
    for(const side of [-1,1]){
      const suffix=side>0?'.L':'.R'
      const foot=footPath(phase+(side>0?0:.5),run,stride)
      const down=.711+bounce-blend*foot.lift
      const pose=legPose(foot.z*blend,down)
      const jumpThigh=side>0?-1.08:-.24
      const jumpKnee=side>0?1.06:1.37
      turn('thigh'+suffix,mix(pose.thigh,jumpThigh,air)-lean,twist*.7)
      turn('shin'+suffix,mix(pose.knee,jumpKnee,air))
      turn('foot'+suffix,mix(foot.pitch*blend-pose.thigh-pose.knee,side>0?.16:-.43,air))
      const sweep=side*drive
      const arm=mix(-sweep*(.48+.47*run)+.10+.21*run,side>0?.58:-.86,air)
      const elbow=mix(.25+.99*run+.16*Math.abs(sweep),.85,air)-.45*falling
      turn('upper_arm'+suffix,arm-lean,-side*run*.11,side*(-.09+.13*run+.39*air+.46*falling))
      turn('forearm'+suffix,-elbow,side*.08,-side*.03)
      turn('hand'+suffix,.037-.064*run,side*.14)
      const grip=(.16+1.14*run)*(1-.86*air)
      turn('knuckles'+suffix,0,0,-side*grip)
      turn('fingers'+suffix,0,0,-side*grip*.91)
    }
  }}
}

function pedestrianMesh(s:Studio,index:number){

    const actor=new TransformNode('passerby',s.scene),p=new Paint()
    const shirt=['3b807e','b97048','573a56','c68924','788ba7','746561','47726e','aa8069','536579','947249','64785e'][index]
    const pants=['343450','343450','343450','624040','343450','515552','51464f','ac9475','514d59','514941','4b4d51'][index]
    const skin=['ac653d','d38854','9c593f','c08158','e29c6f','ab704e','966047','c88a65','825334','b77950','b7875f'][index]
    p.rod(v(0,.76,0),v(0,1.29,0),.153,shirt,.188,10)
    p.oval(0,1.265,0,.229,.112,.137,shirt)
    p.rod(v(0,1.31,0),v(0,1.49,0),.066,skin)
    p.oval(0,1.54,.01,.123,.158,.116,skin)
    p.oval(0,1.615,-.021,.133,.107,.135,'362633')
    if(index===0||index===2)p.oval(0,1.47,-.087,.127,.19,.105,ink)
    if(index===1)p.oval(0,1.67,.013,.153,.102,.173,'ae4524')
    if(index===3)p.oval(0,1.66,.037,.15,.073,.19,'e6c379')
    for(const side of [-1,1])p.oval(.048*side,1.554,.115,.017,.011,.011,ink)
    if(index%2===0)p.oval(0,1.14,-.136,.151,.22,.097,'643b36')
    if(index>=5){
      p.oval(0,1.526,.122,.026,.045,.029,skin,7,3)
      p.rod(v(-.042,1.485,.107),v(.039,1.485,.107),.012,'79504a',.010,5)
      p.box(0,1.235,.105,index===7?.34:.255,.09,.068,index===7?'dec4a0':'b29b81')
      if(index===5||index===8)p.oval(0,1.641,-.021,.143,.091,.145,index===5?'554747':'354552',8,4)
      if(index===6||index===7)p.oval(0,1.46,-.093,.131,.184,.098,'403338',8,4)
      if(index===7||index===9){
        p.rod(v(-.134,1.25,.133),v(.13,.91,.134),.032,'a48c68',.029,6)
        p.box(.17,.89,.123,.146,.22,.12,'6e5544')
      }
    }
    const body=p.mesh('coat',s.paint);body.parent=actor;s.cast(body)
    const limbs:{a:TransformNode,l:TransformNode,side:number}[]=[]
    for(const side of [-1,1]){
      const arm=new Paint(),leg=new Paint()
      arm.rod(v(0,0,0),v(side*.045,-.27,0),.071,shirt,.051)
      arm.rod(v(side*.045,-.27,0),v(side*.045,-.51,.078),.048,skin,.031)
      arm.oval(side*.045,-.531,.086,.041,.061,.035,skin)
      leg.rod(v(0,0,0),v(0,-.4,.018),.088,pants,.063)
      leg.rod(v(0,-.4,.018),v(0,-.76,0),.066,pants,.046)
      leg.oval(0,-.786,.041,.066,.062,.136,ink)
      const a=arm.mesh('sleeve',s.paint),l=leg.mesh('leg',s.paint)
      a.position.set(side*.188,1.29,0);l.position.set(side*.093,.846,0)
      a.parent=l.parent=actor; s.cast(a);s.cast(l)
      limbs.push({a,l,side})
    }
    actor.scaling.setAll([.94,.97,1,1.03,1.06,1.01,.97,.94,1.055,.98,1.026][index])
    return {
      dispose:()=>actor.dispose(),
      draw(person:Pedestrian,t:number){
        const {x,z}=person.body
        actor.position.set(x,ground(person.body),z)
        actor.rotation.y=person.facing
        const stride=Math.min(1,person.speed/.8)
        actor.position.y+=stride*.026*Math.abs(Math.sin(person.phase))
        for(const {a,l,side} of limbs){
          a.rotation.x=.31*side*Math.sin(person.phase)*stride+.025*Math.sin(t*1.5+index)
          l.rotation.x=-.42*side*Math.sin(person.phase)*stride
        }
      }
    }
}

export function pedestrians(s:Studio){
  const people=crowdState()
  const visuals=new Map<Pedestrian,ReturnType<typeof pedestrianMesh>>()
  return {
    bodies:people.map(person=>person.body),
    get active(){return visuals.size},
    update(t:number,dt:number,player:Body,traffic:readonly Body[]=[]){
      let created=false
      for(const person of people){
        const range=distance(player,person.body)
        let visual=visuals.get(person)
        if(range>38){
          visual?.dispose()
          visuals.delete(person)
          continue
        }
        if(!visual&&range<31&&!created){
          visual=pedestrianMesh(s,person.index)
          visuals.set(person,visual)
          created=true
        }
        // Logical occupancy persists through detail failure and visual disposal.
        if(range<32)person.step(dt,[player,...traffic,...people.filter(p=>p!==person).map(p=>p.body)])
        visual?.draw(person,t)
      }
    }
  }
}
