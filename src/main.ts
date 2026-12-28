import './ui/look.css'
import { Engine } from '@babylonjs/core/Engines/engine'
import { ShaderStore } from '@babylonjs/core/Engines/shaderStore'
import { defaultVertexShader } from '@babylonjs/core/Shaders/default.vertex'
import { defaultPixelShader } from '@babylonjs/core/Shaders/default.fragment'
import { postprocessVertexShader } from '@babylonjs/core/Shaders/postprocess.vertex'
import { rgbdDecodePixelShader } from '@babylonjs/core/Shaders/rgbdDecode.fragment'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import {Matrix} from '@babylonjs/core/Maths/math.vector'
import {Vector3, v } from './render/geometry'
import '@babylonjs/loaders/glTF/2.0/glTFLoader'
import {Studio} from './render/light'
import {monsoon} from './render/monsoon'
import {Motion,WALK,SPRINT,AIM} from './player/motion'
import {student,pedestrians} from './player/actor'
import {dismount,drive,nearbyVehicle,parkedVehicles,vehicleBody,vehicleSpecs,type Vehicle} from './player/driving'
import {vehicleVisuals} from './world/vehicle-art'
import {street} from './world/street'
import {spawn,checkpoint,distance,relative,orbitClearFraction,clamp,laneCollisionOwners} from './world/layout'
import {investigate,fresh,reachable,subjects,readBook} from './gameplay/case'
import {controls,element as el} from './ui/input'
import {minimap} from './ui/minimap'

const canvas=el<HTMLCanvasElement>('world')
const paper=el<HTMLDialogElement>('paper')
const save='last-seen:photo-walk:1'
const splash=el('load'), startupStatus=el('loadstatus')
let startupStage='graphics setup', startupFinished=false
let stopStartup:(()=>void)|undefined
let shaderFailure=''
const startupDeadline=window.setTimeout(()=>{
  failStartup(shaderFailure
    ? 'Graphics shaders did not compile. Reload to try again.'
    : 'Startup stalled during '+startupStage+'. Reload to try again.',
  shaderFailure||startupStage)
},30000)

function failStartup(message:string,detail:unknown){
  if(startupFinished)return
  startupFinished=true
  window.clearTimeout(startupDeadline)
  stopStartup?.()
  splash.dataset.state='error'
  startupStatus.textContent=message
  performance.mark('startup:error')
  console.error('[Last Seen startup]',startupStage,detail)
}

async function start(){
  performance.mark('startup:begin')
  // Seed the active WebGL store before material creation or GLB decoding.
  // Missing entries make Babylon fetch .fx paths that a development server can answer with HTML.
  for(const {name,shader} of [defaultVertexShader,defaultPixelShader,postprocessVertexShader,rgbdDecodePixelShader]){
    ShaderStore.ShadersStore[name]=shader
  }
  const engine=new Engine(canvas,true,{stencil:false,preserveDrawingBuffer:true,antialias:true})
  stopStartup=()=>engine.stopRenderLoop()
  engine.onContextLostObservable.add(()=>{
    failStartup('The WebGL context was lost during startup. Reload to try again.','WebGL context lost')
  })
  const shaderObserver=engine.onEffectErrorObservable.add(({effect,errors})=>{
    // Babylon may recover via its material fallbacks. The readiness deadline surfaces persistent failures.
    if(!shaderFailure)shaderFailure=JSON.stringify(effect.name)+' · '+errors
  })
  performance.mark('startup:webgl')
  const low=matchMedia('(pointer:coarse)').matches
  const resize=()=>{engine.setHardwareScalingLevel(Math.max(1,Math.sqrt(innerWidth*innerHeight/(low?850000:2100000))));engine.resize()}
  resize()
  window.addEventListener('resize',resize)
  const scene=new Scene(engine)
  scene.skipPointerMovePicking=true;scene.skipPointerDownPicking=true;scene.skipPointerUpPicking=true
  const cam=new FreeCamera('follow',v(0,2,-5),scene);cam.inputs.clear()
  cam.minZ=.045;cam.maxZ=300;scene.activeCamera=cam
  const studio=new Studio(scene,low)
  let book=fresh()
  try{book=readBook(localStorage.getItem(save))}catch{/* Session-only when storage unavailable. */}
  let p=checkpoint(book.stage),face=0,t=0,speed=0,photo=false,framed=false,started=false
  startupStage='Meher and the starting street'
  const [hero,route]=await Promise.all([
    student(studio).then(hero=>{performance.mark('startup:meher');return hero}),
    street(studio).then(route=>{performance.mark('startup:street');return route})
  ])
  if(startupFinished)return
  startupStage='the first scene render'
  const people=pedestrians(studio)
  const fleet=parkedVehicles(),vehicles=vehicleVisuals(studio,fleet)
  let mounted:Vehicle|undefined
  let vehicleNearby:Vehicle|undefined
  const jumpButton=el('jump')
  const startCell=route.cells.at(p)?.id
  let motion=new Motion(p),water=0
  const weather=monsoon(studio,low)
  let fade=0,toast=0,debug=false
  const input=controls(canvas,command),view=input.state
  const gpsPanel=el('gps')
  const gps=minimap(gpsPanel,el<HTMLCanvasElement>('gpsmap'),el('gps-distance'))
  const overlay=[el('storyhud'),document.querySelector<HTMLElement>('#hud aside')!]
  let occupied:DOMRect[]=[]
  const hudBounds=new ResizeObserver(()=>{occupied=overlay.map(item=>item.getBoundingClientRect())})
  hudBounds.observe(el('hud'))
  overlay.forEach(item=>hudBounds.observe(item))
  if(book.stage)view.yaw=0
  if(new URLSearchParams(location.search).has('streamProbe')){
    // Read-only state for the traversal harness. Inputs still use the real controller.
    Object.defineProperty(window,'streamProbe',{value:(detail=true)=>{
      const player={at:route.cells.at(p)?.id,point:p,y:motion.y,floor:motion.floor,grounded:motion.grounded,speed}
      if(!detail)return player
      return {...route.cells.snapshot(),...player,raining:studio.wet,water,stage:book.stage,photos:book.photos.length,
        gpsStage:gpsPanel.dataset.stage,collisionOwners:laneCollisionOwners(),
        people:people.active,pedestrianBodies:people.bodies.map(body=>({...body})),
        vehicles:vehicles.count,driving:mounted?.kind??null,
        vehicleStates:fleet.map(vehicle=>({...vehicle})),meshes:scene.meshes.length,textures:scene.textures.length,materials:scene.materials.length,
        activeMeshes:scene.getActiveMeshes().length,triangles:Math.round(scene.getActiveIndices()/3),
        draws:engine._drawCalls.current}
    }})
  }
  const signal=(msg:string)=>{el('toast').textContent=msg;el('toast').hidden=false;toast=t+3}
  function mission(){
    const target=subjects[book.stage]
    el('count').textContent=target?'The missing roll    /    0'+(book.stage+1)+' of 03':'Case complete    /    03 of 03'
    el('objective').textContent=target?.title??'The missing roll'
    el('hint').textContent=target?.hint??'Both photos are saved in your notes.'
  }
  mission()
  function notes(help=false){
    input.clear()
    el('again').hidden=help||!book.stage
    el('pages').innerHTML=help?
      '<h2>On foot</h2><p>Walk with WASD or the touch stick. Hold Shift or push the stick to its edge to sprint. Press Space or tap the up arrow to jump. Drag to look around, use the arrow keys to aim and scroll to zoom.</p><p>Follow the gold diamond. Press E to inspect a clue or line up a shot. Adjust the framing, then click or press E or Space to take the photo. C puts the camera away.</p><p>J opens your notebook. N toggles night, R toggles rain and F3 shows performance. Esc closes panels.</p>':
      '<h2>The missing roll</h2><p>Someone left a roll of film for me at Noor Photo. I need to find out what’s on it.</p>'+
      subjects.slice(0,book.stage).map((sub,i)=>'<article>'+(i?'<img alt="Evidence photo" src="'+book.photos[i-1]+'">':'')+'<strong>'+sub.name+'</strong><br>'+sub.note+'</article>').join('')+
      '<small>'+(subjects[book.stage]?.title??'End of the photo walk')+'</small>'
    paper.showModal()
    el('pages').scrollTop=help||!book.stage?0:el('pages').scrollHeight
  }
  function togglePhoto(on:boolean){
    photo=on;framed=false;hero.root.setEnabled(!on)
    el('finder').hidden=!on;el('camera').classList.toggle('on',on)
    el('mission').hidden=on;el('controls').hidden=on
    gpsPanel.hidden=on||!gps
    el('jump').hidden=on
  }
  function snapshot(){
    const c=document.createElement('canvas');c.width=480;c.height=Math.round(480*canvas.height/canvas.width)
    c.getContext('2d')!.drawImage(canvas,canvas.width*.11,canvas.height*.08,canvas.width*.78,canvas.height*.84,0,0,c.width,c.height)
    return c.toDataURL('image/jpeg',.8)
  }
  function command(code:string){
    if(!started)return
    if(paper.open){
      if(code==='Restart'){
        if(mounted)mounted.speed=0
        mounted=undefined
        jumpButton.setAttribute('aria-label','Jump')
        jumpButton.classList.remove('brake')
        book=fresh();mission();p={...spawn};motion=new Motion(p);face=0;view.yaw=-.125;view.pitch=.135;togglePhoto(false)
        try{localStorage.removeItem(save)}catch{signal('Storage unavailable')}
        paper.close()
      }else if(['Escape','KeyJ','Slash'].includes(code))paper.close()
      return
    }
    if(code==='KeyJ'||code==='Slash')notes(code==='Slash')
    if(code==='F3'){debug=!debug;el('stats').hidden=!debug}
    if(code==='KeyN'||code==='KeyR'){
      studio.change(code==='KeyN'?!studio.night:studio.night,code==='KeyR'?!studio.wet:studio.wet)
      el('day').classList.toggle('on',studio.night);el('wet').classList.toggle('on',studio.wet)
    }
    if(mounted){
      if(code==='KeyE'){
        const landing=dismount(mounted,fleet,people.bodies)
        if(!landing){signal(Math.abs(mounted.speed)>.55?'Brake before getting out.':'Leave room beside the vehicle.');return}
        mounted.speed=0
        p=landing;motion=new Motion(p);mounted=undefined
        jumpButton.setAttribute('aria-label','Jump')
        jumpButton.classList.remove('brake')
      }
      return
    }
    if(code==='KeyE'&&!photo&&motion.grounded){
      const ready=nearbyVehicle(p,fleet)
      if(ready){
        mounted=ready
        p={x:ready.x,z:ready.z};motion=new Motion(p)
        jumpButton.setAttribute('aria-label','Brake')
        jumpButton.classList.add('brake')
        view.yaw=ready.yaw
        signal(low?'Stick to drive · hold ■ to brake':'WASD to drive · Space to brake · E to exit')
        return
      }
    }
    if(code==='Space'&&!photo){motion.jump();return}
    if(code==='Escape')togglePhoto(false)
    if(!motion.grounded)return
    if(code==='KeyC')togglePhoto(!photo)
    if(code==='KeyE'||(photo&&['Space','Shutter'].includes(code))){
      const stage=book.stage,obj=subjects[stage]
      if(!obj){notes();return}
      if(!reachable(stage,p)){
        signal(!stage?'Check the counter inside Noor Photo.':distance(p,obj)>obj.range?
          'Move closer to the gold marker.':distance(p,obj)<(stage===2?4.42:1)?
          'Step back to fit the subject in the frame.':'Something blocks the view. Try a few steps to the side.')
        return
      }
      if(stage>0&&!photo){
        view.yaw=Math.atan2(obj.x-p.x,obj.z-p.z)
        view.pitch=Math.atan2(motion.y+1.52-obj.y,distance(p,obj))
        togglePhoto(true);return
      }
      if(stage>0&&!framed){signal('Centre the subject in the focus box.');return}
      if(investigate(book,p,framed,stage?snapshot():'')){
        if(stage)canvas.animate([{opacity:.25},{opacity:1}],{duration:190})
        togglePhoto(false);mission();notes()
        try{localStorage.setItem(save,JSON.stringify(book))}catch{signal('Keeping notes for this session only.')}
      }
    }
  }
  function syncCamera(){
    if(mounted){
      const pivot=v(p.x,1.22,p.z)
      const forward=v(Math.sin(mounted.yaw),0,Math.cos(mounted.yaw))
      cam.fov=.93
      cam.position.copyFrom(pivot.subtract(forward.scale(mounted.kind==='car'?5.25:4.55)))
      cam.position.y=mounted.kind==='scooter'?2.35:2.7
      cam.setTarget(pivot.add(forward.scale(2.15)))
      hero.root.setEnabled(mounted.kind!=='car')
      return
    }
    const h=motion.floor,inside=p.x<-9.95
    const pivot=v(p.x,h+(photo?1.52:1.21+.58*(motion.y-h)),p.z)
    const dir=v(Math.sin(view.yaw)*Math.cos(view.pitch),-Math.sin(view.pitch),Math.cos(view.yaw)*Math.cos(view.pitch))
    cam.fov=photo?.78:innerHeight>innerWidth?1.22:.95
    if(photo)cam.position.copyFrom(pivot)
    else{
      const dest=pivot.subtract(dir.scale(inside?2.86:view.dist))
      const f=orbitClearFraction(pivot,dest,.16)
      Vector3.LerpToRef(pivot,dest,Math.max(.04,f-.025),cam.position)
      cam.position.y=clamp(cam.position.y,h+.31,cam.position.x<-8.1?2.31:6)
      hero.root.setEnabled(Vector3.Distance(pivot,cam.position)>.65)
    }
    cam.setTarget(photo?pivot.add(dir):pivot)
  }
  let lastLabel=''
  function marker(){
    const obj=subjects[book.stage],way=el('way'),action=el('action')
    if(mounted||(!photo&&motion.grounded&&vehicleNearby)){
      way.hidden=true
      action.hidden=false
      const label=mounted?'Exit '+vehicleSpecs[mounted.kind].label:'Drive '+vehicleSpecs[vehicleNearby!.kind].label
      if(lastLabel!==label){action.textContent=(low?'':'E   ·   ')+label;lastLabel=label}
      return
    }
    way.hidden=!obj||photo;action.hidden=!obj
    if(!obj)return
    const wx=engine.getRenderWidth(),wy=engine.getRenderHeight()
    const aim=v(obj.x,obj.y,obj.z)
    const screen=Vector3.Project(aim,Matrix.IdentityReadOnly,scene.getTransformMatrix(),cam.viewport.toGlobal(wx,wy))
    const x=screen.x/wx,y=screen.y/wy,behind=screen.z>1||screen.z<0
    const can=motion.grounded&&reachable(book.stage,p)
    framed=photo&&can&&!behind&&Math.abs(x-.5)<.095&&Math.abs(y-.5)<.094
    el('finder').classList.toggle('good',framed)
    if(!photo){
      const toRight=Math.sin(Math.atan2(obj.x-p.x,obj.z-p.z)-view.yaw)>0
      const w=innerWidth,h=innerHeight
      let left=clamp((behind?(toRight?.94:.06):x)*w,36,w-36)
      const end=h*(h<470?.64:.77)
      let bottom=clamp((behind?.51:y-.025)*h,.2*h,end)
      for(const rect of occupied){
        if(left+36<=rect.left||left-36>=rect.right||bottom<=rect.top||bottom-45>=rect.bottom)continue
        if(rect.bottom+51<=end)bottom=rect.bottom+51
        else if(rect.right+40<=w-36)left=rect.right+40
        else left=Math.max(36,rect.left-40)
      }
      way.style.left=left+'px';way.style.top=bottom+'px'
      way.querySelector('b')!.textContent=(behind?(toRight?'▶ ':'◀ '):'')+Math.ceil(distance(p,obj))+' m'
    }
    action.hidden=!photo&&!can
    const label=photo?(framed?'Take photo':'Exit camera'):book.stage?'Line up photo':'Open envelope'
    if(lastLabel!==label){action.textContent=(low?'':'E   ·   ')+label;lastLabel=label}
    if(photo&&!framed)action.textContent='Exit camera'
  }
  const frames:number[]=[]
  el('action').onclick=()=>command(photo&&!framed?'Escape':'KeyE')
  function tick(){
    const ms=engine.getDeltaTime(),dt=Math.min(.07,ms/1000)
    const before=p
    if(started&&!paper.open){
      t+=dt
      const {forward,right,run}=input.step(dt)
      if(mounted){
        drive(mounted,{throttle:forward,steer:right,brake:view.keys.has('Space')},dt,fleet,people.bodies)
        p={x:mounted.x,z:mounted.z}
        face=view.yaw=mounted.yaw
        speed=Math.abs(mounted.speed)
        hero.ride(p,face,vehicleSpecs[mounted.kind].seat,mounted.kind==='scooter'?mounted.steer:0)
      }else{
        const dir=relative(forward,right,view.yaw),amount=Math.hypot(dir.x,dir.z)
        const delta=amount>.08?dt*(photo?AIM:run?SPRINT:WALK):0
        const near=fleet.filter(vehicle=>distance(vehicle,p)<8).map(vehicle=>vehicleBody(vehicle))
        p=motion.advance(p,dir.x*delta,dir.z*delta,dt,near.length?[...people.bodies,...near]:people.bodies)
        if(amount>.08){
          const diff=Math.atan2(dir.x,dir.z)-face
          face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*14))
          if(!fade)fade=t+2
        }
        speed=distance(before,p)/Math.max(dt,.001)
        hero.animate(p,face,speed,dt,t,motion)
      }
      vehicleNearby=!mounted&&p.x>104?nearbyVehicle(p,fleet):undefined
      const traffic=fleet.filter(vehicle=>distance(p,vehicle)<42)
        .map(vehicle=>vehicleBody(vehicle,vehicle===mounted?Math.min(1.4,speed*.22):0))
      people.update(t,dt,{...p,radius:.28},traffic)
      vehicles.update(p)
      studio.follow(p);syncCamera()
      water=weather(t,dt,p)
      if(t>toast)el('toast').hidden=true
      if(fade&&t>fade)el('controls').style.opacity='0'
    }
    const step=Math.max(.001,dt)
    route.update(t,p,{x:(p.x-before.x)/step,z:(p.z-before.z)/step},
      {x:Math.sin(view.yaw),z:Math.cos(view.yaw)},!motion.grounded)
    engine._drawCalls.fetchNewFrame()
    scene.render()
    route.cells.presented()
    marker()
    gps?.update(p,face,book.stage,performance.now())
    if(!started&&(!startCell||route.cells.startReady(startCell))&&scene.isReady()){
      started=true;startupFinished=true;splash.hidden=true
      window.clearTimeout(startupDeadline)
      engine.onEffectErrorObservable.remove(shaderObserver)
      performance.mark('interactive')
    }
    if(started&&ms>0){frames.push(ms);if(frames.length>360)frames.shift()}
    if(debug&&scene.getFrameId()%12===0){
      const timings=frames.slice().sort((a,b)=>a-b)
      const bytes=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,r)=>n+(r as PerformanceResourceTiming).transferSize,0)
      el('stats').textContent=['Local metres  '+p.x.toFixed(1)+' / '+p.z.toFixed(1),
       'Speed  '+speed.toFixed(2)+' m/s   lift  '+(motion.y-motion.floor).toFixed(2)+' m   water  '+Math.round(water*100)+'%',
       'Cell  '+(route.cells.at(p)?.id??'edge')+'   active  '+route.cells.active.join(', '),
       'Requested  '+(route.cells.requested.join(', ')||'none')+'   manifest cache  '+route.cells.bytes+' B',
       'Retained  '+(route.cells.retained.join(', ')||'none'),
       'FPS  '+engine.getFps().toFixed(1)+'   P50 / P95  '+[.5,.95].map(q=>timings[Math.floor(timings.length*q)]?.toFixed(1)).join(' / ')+' ms',
       'Draws  '+engine._drawCalls.current+'   triangles  '+Math.round(scene.getActiveIndices()/3),
       'Meshes  '+scene.getActiveMeshes().length+' / '+scene.meshes.length+'   textures  '+scene.textures.length,
       'Transfer  '+(bytes/1e6).toFixed(2)+' MB',
       gps?.debug()??'GPS unavailable'].join('\n')
    }
  }
  hero.animate(p,face,0,0,0,motion);syncCamera()
  performance.mark('startup:render-loop')
  engine.runRenderLoop(()=>{
    if(started){tick();return}
    try{tick()}catch(error){
      failStartup('The first frame could not render. Reload to try again.',error)
    }
  })
}
start().catch(error=>{
  const message=error instanceof Error?error.message:String(error)
  failStartup('Unable to start during '+startupStage+' · '+message,error)
})
