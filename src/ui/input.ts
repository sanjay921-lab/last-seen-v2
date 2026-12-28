import {clamp} from '../world/layout'
export function element<T extends HTMLElement=HTMLElement>(id:string){return document.getElementById(id)! as T}
export function controls(canvas:HTMLCanvasElement,command:(code:string)=>void){
  const keys=new Set<string>()
  const state={x:0,y:0,yaw:-.125,pitch:.135,dist:3.65,keys}
  let drag=-1,joystick=-1,lastX=0,lastY=0,moved=0
  const stick=element('stick'),nub=stick.firstElementChild as HTMLElement
  const clear=()=>{keys.clear();state.x=state.y=0;drag=joystick=-1;nub.style.transform=''}
  window.addEventListener('blur',clear)
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(['Space','F3','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
    keys.add(e.code)
    if(!e.repeat)command(e.code)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  canvas.onpointerdown=e=>{
    if(drag!==-1)return
    drag=e.pointerId;lastX=e.clientX;lastY=e.clientY;moved=0;canvas.setPointerCapture(drag)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag)return
    const dx=e.clientX-lastX,dy=e.clientY-lastY
    moved+=Math.abs(dx)+Math.abs(dy)
    state.yaw+=dx*.005;state.pitch=clamp(state.pitch+dy*.0035,-.78,.91)
    lastX=e.clientX;lastY=e.clientY
  }
  canvas.onpointerup=e=>{if(e.pointerId===drag){drag=-1;if(moved<6)command('Shutter')}}
  canvas.onlostpointercapture=()=>drag=-1
  canvas.onwheel=e=>{state.dist=clamp(state.dist+Math.sign(e.deltaY)*.32,1.8,5.6)}
  stick.onpointerdown=e=>{joystick=e.pointerId;stick.setPointerCapture(joystick);steer(e)}
  function steer(e:PointerEvent){
    if(joystick!==e.pointerId)return
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const scale=Math.max(41,Math.hypot(x,y))
    state.x=x/scale;state.y=-y/scale
    nub.style.transform='translate('+state.x*40+'px,'+(-state.y*40)+'px)'
  }
  stick.onpointermove=steer
  const jump=element('jump')
  jump.onpointerdown=e=>{
    e.preventDefault()
    jump.setPointerCapture(e.pointerId)
    keys.add('Space')
    command('Space')
  }
  jump.onpointerup=jump.onpointercancel=jump.onlostpointercapture=()=>{keys.delete('Space')}
  stick.onlostpointercapture=()=>{state.x=state.y=0;joystick=-1;nub.style.transform=''}
  for(const [key,code] of Object.entries({action:'KeyE',day:'KeyN',wet:'KeyR',help:'Slash',journal:'KeyJ',camera:'KeyC',close:'Escape',resume:'Escape',again:'Restart'})){
    element(key).onclick=e=>{(e.currentTarget as HTMLElement).blur();command(code)}
  }
  return {...{state,clear},step(dt:number){
    const pressed=(k:string)=>Number(keys.has(k))
    state.yaw+=(pressed('ArrowRight')-pressed('ArrowLeft'))*dt*2.2
    state.pitch=clamp(state.pitch+(pressed('ArrowDown')-pressed('ArrowUp'))*dt*1.6,-.78,.91)
    return {forward:pressed('KeyW')-pressed('KeyS')+state.y,right:pressed('KeyD')-pressed('KeyA')+state.x,
      run:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(state.x,state.y)>.92}
  }}
}
