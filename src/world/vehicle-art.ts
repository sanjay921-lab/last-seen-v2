import {Paint,v} from '../render/geometry'
import type {Studio} from '../render/light'
import {distance,type Point} from './layout'
import type {Vehicle} from '../player/driving'

const tyre='38373d',steel='8d8983',dark='494b52',glass='536d70',cream='dccba1'
type Section=readonly [z:number,width:number,bottom:number,belt:number,top:number]

function shell(p:Paint,sections:readonly Section[],tone:string,trim:string){
  const rings=sections.map(([z,w,belt0,belt1,top])=>[
    v(-w*.43,belt0,z),v(w*.43,belt0,z),v(w*.5,belt1,z),
    v(w*.39,top,z),v(-w*.39,top,z),v(-w*.5,belt1,z)
  ])
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i]
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      const mid=a[j].add(a[k])
      p.face([a[j],a[k],b[k],b[j]],j===0||j===1||j===5?trim:tone,v(mid.x,mid.y-(sections[i-1][2]+sections[i-1][4]),0))
    }
  }
  p.face(rings[0],trim,v(0,0,-1))
  p.face(rings.at(-1)!,tone,v(0,0,1))
}
function wheel(p:Paint,x:number,z:number,r:number,width:number){
  p.rod(v(x-width/2,r,z),v(x+width/2,r,z),r,tyre,r,14)
  const sign=x<0?-1:1,edge=x+sign*width/2
  p.rod(v(edge,r,z),v(edge+sign*.028,r,z),r*.53,steel,r*.51,10)
  p.rod(v(edge,r,z),v(edge+sign*.038,r,z),r*.19,'625e59',r*.18,8)
}
function compact(p:Paint){
  shell(p,[[-1.76,1.43,.28,.63,.74],[-1.45,1.64,.26,.79,.89],
    [.72,1.66,.26,.75,.85],[1.42,1.56,.27,.63,.78],[1.76,1.36,.30,.61,.68]],'8b4646','703d3e')
  shell(p,[[-1.28,1.40,.72,.88,.97],[-.79,1.46,.77,1.19,1.40],
    [.34,1.4,.75,1.19,1.40],[.86,1.41,.70,.86,.94]],glass,'466166')
  p.box(0,1.404,-.24,1.02,.044,1.13,'a65e53')
  p.box(0,1.383,-.84,1.06,.063,.09,'9e5c51')
  for(const sign of [-1,1]){
    const side=sign*.727
    p.box(side,1.009,-.17,.11,.45,.13,'824741')
    p.box(sign*.798,.669,-.16,.075,.072,1.93,'a85e56')
    p.box(sign*.766,.912,.42,.20,.108,.16,'864e49')
    p.box(sign*.807,.667,-.47,.031,.043,.17,cream)
    p.box(sign*.48,.56,1.769,.31,.12,.038,cream)
    p.box(sign*.53,.56,-1.77,.22,.14,.049,'b65d4b')
    for(const z of [-1.15,1.12])wheel(p,sign*.727,z,.268,.204)
  }
  p.box(0,.38,1.76,1.37,.11,.08,dark)
  p.box(0,.38,-1.76,1.36,.11,.08,dark)
  p.box(0,.49,1.767,.63,.09,.026,dark)
  p.box(0,.49,-1.806,.28,.088,.022,'d4c5a3')
}
function scooter(p:Paint){
  for(const z of [-.657,.672])wheel(p,0,z,.247,.126)
  shell(p,[[-.91,.46,.30,.59,.65],[-.55,.61,.25,.54,.71],
    [.06,.47,.26,.42,.49],[.44,.47,.24,.43,.52]],'537d76','46655f')
  p.box(0,.326,.18,.50,.09,.68,'526563')
  p.oval(0,.707,-.44,.28,.081,.47,'514a49',10,4)
  p.oval(0,.67,.43,.252,.297,.135,'6c9b87',9,4)
  p.oval(0,.344,.643,.191,.17,.29,'628574',9,4)
  p.rod(v(0,.41,.63),v(0,1.05,.46),.065,dark)
  p.rod(v(-.33,1.045,.48),v(.33,1.045,.48),.034,dark)
  p.oval(0,1.01,.546,.152,.104,.074,cream,8,4)
  p.box(0,.49,-.907,.233,.113,.055,'9e5048')
  for(const sign of [-1,1]){
    p.rod(v(sign*.25,1.04,.47),v(sign*.33,1.23,.54),.017,steel)
    p.oval(sign*.33,1.23,.55,.076,.046,.025,glass,7,3)
  }
}
function tirri(p:Paint){
  shell(p,[[-1.29,1.25,.245,.59,.73],[-1.08,1.34,.23,.67,.81],
    [.41,1.26,.23,.49,.60],[1.27,.76,.24,.42,.58]],'50766a','465e57')
  p.box(0,.58,-.72,1.09,.114,.50,'88705a')
  p.box(0,.75,-1.00,1.07,.36,.14,'8e7862')
  p.box(0,.51,.32,.74,.10,.44,'5f5048')
  p.box(0,.82,1.02,.78,.56,.086,'657d6a')
  p.box(0,1.24,1.035,.74,.28,.057,glass)
  p.box(0,1.015,1.065,.53,.093,.054,'d4ad70')
  for(const sign of [-1,1]){
    wheel(p,sign*.559,-.753,.231,.162)
    for(const z of [-1.22,.94])p.rod(v(sign*.59,.57,z),v(sign*.58,1.58,z),.045,'a89157')
    p.box(sign*.610,.688,-.54,.092,.063,1.17,'d0b16d')
    p.box(sign*.425,.56,-1.29,.19,.096,.064,'af564c')
  }
  wheel(p,0,1.01,.23,.137)
  shell(p,[[-1.28,1.28,1.52,1.58,1.65],[-.91,1.34,1.56,1.66,1.72],
    [.69,1.32,1.55,1.65,1.71],[1.02,1.24,1.52,1.57,1.64]],'b99c61','9f8b5b')
  p.box(0,.461,-1.309,.319,.09,.028,cream)
}

const models={car:compact,scooter,tirri}
export function vehicleVisuals(s:Studio,roster:readonly Vehicle[]){
  const active=new Map<Vehicle,ReturnType<Paint['mesh']>>()
  return {
    get count(){return active.size},
    update(player:Point){
      let created=false
      for(const [vehicle,mesh] of active){
        if(distance(player,vehicle)>46){mesh.dispose();active.delete(vehicle)}
      }
      for(const vehicle of roster){
        let mesh=active.get(vehicle)
        if(!mesh&&distance(player,vehicle)<36&&!created){
          const paint=new Paint()
          models[vehicle.kind](paint)
          mesh=paint.mesh(vehicle.kind,s.paint)
          s.cast(mesh);active.set(vehicle,mesh)
          created=true
        }
        if(mesh){
          mesh.position.set(vehicle.x,0,vehicle.z)
          mesh.rotation.y=vehicle.yaw
          if(vehicle.kind==='scooter')mesh.rotation.z=-vehicle.steer*vehicle.speed*.024
        }
      }
    }
  }
}
