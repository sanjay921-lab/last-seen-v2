import {Scene} from '@babylonjs/core/scene'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight'
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture'
import {v,col,Color3,Color4,Paint,seeded} from './geometry'
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh'
import type {Point} from '../world/layout'

export class Studio{
  paint:StandardMaterial
  lit:StandardMaterial
  shadow:ShadowGenerator
  sky:ReturnType<Paint['mesh']>
  sun:DirectionalLight
  fill:HemisphericLight
  night=false; wet=false
  street:StandardMaterial
  constructor(public scene:Scene,low:boolean){
    const fill=this.fill=new HemisphericLight('sky fill',v(-.12,1,-.24),scene)
    const sun=this.sun=new DirectionalLight('sun',v(-.82,-1,.44).normalize(),scene)
    sun.position=v(24,31,-14);sun.shadowMinZ=1;sun.shadowMaxZ=93
    sun.orthoLeft=-26;sun.orthoRight=26;sun.orthoBottom=-26;sun.orthoTop=26;sun.autoUpdateExtends=false
    const shadow=this.shadow=new ShadowGenerator(low?1024:2048,sun)
    shadow.bias=.00043;shadow.normalBias=.034
    shadow.usePercentageCloserFiltering=true
    shadow.filteringQuality=ShadowGenerator.QUALITY_LOW
    const paint=this.paint=new StandardMaterial('gouache',scene)
    paint.specularColor=Color3.Black()
    const tex=new DynamicTexture('grain',512,scene,true)
    const g=tex.getContext(),rand=seeded(1478)
    tex.wrapU=tex.wrapV=Texture.WRAP_ADDRESSMODE
    g.fillStyle='#fff';g.fillRect(0,0,512,512)
    for(let i=0;i<10500;i++){
      g.fillStyle='rgba(89,62,64,'+(rand()*.17)+')'
      g.fillRect(rand()*512,rand()*512,rand()*(i<850?36:4),rand()*(i<850?10:3))
    }
    tex.update()
    paint.diffuseTexture=tex
    this.street=new StandardMaterial('asphalt',scene)
    this.street.diffuseTexture=tex
    this.lit=new StandardMaterial('windows',scene)
    this.lit.disableLighting=true;this.lit.emissiveColor=Color3.White()
    const skyPaint=new StandardMaterial('atmosphere',scene)
    skyPaint.disableLighting=true;skyPaint.emissiveColor=Color3.White();skyPaint.fogEnabled=false
    const dome=new Paint()
    for(let j=0;j<7;j++)for(let i=0;i<24;i++){
      const pt=(a:number,b:number)=>v(105*Math.sin(a*Math.PI/12),b,105*Math.cos(a*Math.PI/12))
      const h=[-90,-5,5,15,28,55,100,240]
      const colors=['ffe7c1','ffe7c1','ffdcae','a3dbe4','77bedb','558fc2','4974b1','406591']
      const points=[pt(i,h[j]),pt(i+1,h[j]),pt(i+1,h[j+1]),pt(i,h[j+1])]
      dome.face(points,colors[j],points[0].negate())
      const hi=col(colors[j+1])
      dome.colors.splice(-8,8,hi.r,hi.g,hi.b,1,hi.r,hi.g,hi.b,1)
    }
    for(let i=0;i<45;i++){
      const a=rand()*Math.PI*2,x=Math.cos(a)*79,z=Math.sin(a)*79,h=10+rand()*32
      for(let j=0;j<6;j++)dome.oval(x+rand()*11,h+rand()*2,z+rand()*6,3+rand()*6,1+rand()*2.4,4,'fff0cd',8,4,.1,rand)
    }
    this.sky=dome.mesh('sky',skyPaint); this.sky.infiniteDistance=true;this.sky.receiveShadows=false
    scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=15
    this.change(false,false)
  }
  change(night:boolean,wet:boolean){
    this.night=night;this.wet=wet
    const {sun,fill,scene}=this
    sun.diffuse=col(night?'95baff':wet?'e8efff':'ffdaa0')
    sun.intensity=night?.37:wet?.36:.89
    fill.diffuse=col(night?'7b8fc3':wet?'d8e5f3':'ffe7cf')
    fill.groundColor=col(night?'6c627e':'d4b3ad')
    fill.intensity=night?.58:wet?.87:.69
    this.shadow.setDarkness(wet?.7:.17)
    scene.fogColor=col(night?'283555':wet?'adc1c9':'ffdfba')
    scene.clearColor=Color4.FromColor3(scene.fogColor)
    scene.fogEnd=night?59:wet?56:82
    ;(this.sky.material as StandardMaterial).emissiveColor=col(night?'24345a':wet?'c1cddd':'ffffff')
    this.lit.emissiveColor=col(night?'ffdf9e':'fff5df')
    this.street.diffuseColor=col(wet?'838fa1':'ffffff')
    this.street.specularColor=col(wet?'4d6688':'000000')
  }
  cast(m:AbstractMesh){
    this.shadow.addShadowCaster(m,false)
    m.receiveShadows=true
    m.onDisposeObservable.addOnce(()=>this.shadow.removeShadowCaster(m,false))
  }
  follow(p:Point) {
    this.sun.position.set(Math.floor(p.x*.5)*2+32.8,40,Math.floor(p.z*.5)*2-17.6)
  }
}
