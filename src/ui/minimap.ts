import {clamp,type Point} from '../world/layout'
import {mapGeometry,StoryGPS} from '../world/navigation'
import {mapHeading,mapPoint} from './map-projection'
import {parkingApron} from '../world/sector17-layout'

const charcoal='#202529', amber='#edbc69'
const left=-19,top=135,mapWidth=parkingApron.x1-left+8,mapHeight=176,tilesPerMetre=8

function makeBasemap(){
  const bitmap=document.createElement('canvas')
  bitmap.width=mapWidth*tilesPerMetre;bitmap.height=mapHeight*tilesPerMetre
  const ctx=bitmap.getContext('2d')!
  ctx.setTransform(tilesPerMetre,0,0,tilesPerMetre,-left*tilesPerMetre,top*tilesPerMetre)
  ctx.fillStyle=charcoal
  ctx.fillRect(left,-top,mapWidth,mapHeight)
  function rectangle(area:{x0:number,x1:number,z0:number,z1:number},fill:string,edge?:string){
    const {x0,x1,z0,z1}=area
    ctx.fillStyle=fill;ctx.fillRect(x0,-z1,x1-x0,z1-z0)
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.16;ctx.strokeRect(x0,-z1,x1-x0,z1-z0)}
  }
  mapGeometry.buildings.forEach(block=>rectangle(block,'#303538','#454a4c'))
  rectangle(mapGeometry.shop,'#383c3e','#676d70')
  mapGeometry.pavements.forEach(walk=>rectangle(walk,'#969b9f','#b0b5b8'))
  mapGeometry.roads.forEach(road=>rectangle(road,'#686e72'))
  Object.values(mapGeometry.sectorFloors).forEach(floor=>rectangle(floor,'#99948b','#b5aa98'))
  rectangle(parkingApron,'#676e72','#867f75')
  mapGeometry.planting.forEach(bed=>rectangle(bed,'#68785e'))
  ctx.strokeStyle='#9da3a7';ctx.lineWidth=.17
  ctx.setLineDash([1.2,1.3])
  for(const [from,to] of [[-37,19],[33,85]]){
    ctx.beginPath();ctx.moveTo(0,-from);ctx.lineTo(0,-to);ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.fillStyle='#c0c4c5'
  for(const z of mapGeometry.crossings){
    for(let x=-4.5;x<=4.5;x+=.85)ctx.fillRect(x,-z-.8,.41,1.6)
  }
  // The thin line marks Noor Photo's open threshold.
  ctx.fillStyle='#b6babc';ctx.fillRect(-10.22,-8.85,.33,1.7)
  return bitmap
}

export function minimap(panel:HTMLElement,canvas:HTMLCanvasElement,readout:HTMLElement){
  const ctx=canvas.getContext('2d')
  if(!ctx){panel.hidden=true;return null}
  const base=makeBasemap(),gps=new StoryGPS()
  const samples=new Float64Array(600)
  let count=0,head=0,width=0,height=0,ratio=1,pixelScale=1
  let lastTime=-Infinity,lastX=Infinity,lastZ=Infinity,lastFace=Infinity,lastRevision=-1
  let layoutChanged=true
  const resize=new ResizeObserver(([entry])=>{
    const {width:w,height:h}=entry.contentRect
    if(w>0&&h>0){width=w;height=h;layoutChanged=true}
  })
  resize.observe(canvas)

  function draw(p:Point,face:number){
    if(!ctx)return
    const cx=width/2,cy=height/2
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.fillStyle=charcoal;ctx.fillRect(0,0,width,height)
    const corner=mapPoint({x:left,z:top},p,width,height,pixelScale)
    ctx.drawImage(base,corner.x,corner.y,mapWidth*pixelScale,mapHeight*pixelScale)

    const path=gps.route?.points
    if(path&&path.length>1&&!gps.arrived){
      const a=path[gps.segment],b=path[gps.segment+1],fraction=gps.fraction
      ctx.beginPath()
      ctx.moveTo(cx+(a.x+(b.x-a.x)*fraction-p.x)*pixelScale,cy-(a.z+(b.z-a.z)*fraction-p.z)*pixelScale)
      for(let i=gps.segment+1;i<path.length;i++){
        ctx.lineTo(cx+(path[i].x-p.x)*pixelScale,cy-(path[i].z-p.z)*pixelScale)
      }
      ctx.lineJoin='round';ctx.lineCap='round'
      ctx.strokeStyle='#312921';ctx.lineWidth=5;ctx.stroke()
      ctx.strokeStyle=amber;ctx.lineWidth=2.6;ctx.stroke()
    }
    if(gps.destination){
      const target=mapPoint(gps.destination,p,width,height,pixelScale)
      const dx=target.x-cx,dy=target.y-cy
      const limit=Math.max(1,Math.abs(dx)/(cx-11),Math.abs(dy)/(cy-11))
      const x=cx+dx/limit,y=cy+dy/limit
      ctx.beginPath()
      ctx.moveTo(x,y-5.4);ctx.lineTo(x+5.4,y);ctx.lineTo(x,y+5.4);ctx.lineTo(x-5.4,y);ctx.closePath()
      ctx.fillStyle=limit===1?amber:charcoal;ctx.fill()
      ctx.strokeStyle=limit===1?'#29231b':amber;ctx.lineWidth=1.5;ctx.stroke()
    }

    const heading=mapHeading(face)
    ctx.beginPath()
    ctx.moveTo(cx+heading.x*8.5,cy+heading.y*8.5)
    ctx.lineTo(cx-heading.x*6-heading.y*5.2,cy-heading.y*6+heading.x*5.2)
    ctx.lineTo(cx-heading.x*3,cy-heading.y*3)
    ctx.lineTo(cx-heading.x*6+heading.y*5.2,cy-heading.y*6-heading.x*5.2)
    ctx.closePath()
    ctx.strokeStyle='#192024';ctx.lineJoin='round';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle='#fff8e9';ctx.fill()
  }

  return {
    update(p:Point,face:number,stage:number,now:number){
      if(!width||!height||panel.hidden)return
      const nextRatio=Math.min(2,window.devicePixelRatio||1)
      if(now-lastTime<1000/30)return
      if(layoutChanged||nextRatio!==ratio){
        ratio=nextRatio;pixelScale=width/45
        canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
        layoutChanged=true
      }
      const start=performance.now()
      gps.update(p,stage,now)
      const changed=layoutChanged||gps.revision!==lastRevision
        ||Math.abs(p.x-lastX)+Math.abs(p.z-lastZ)>.02||Math.abs(face-lastFace)>.012
      lastTime=now
      if(!changed)return
      draw(p,face)
      const status=gps.destination
        ?gps.arrived?'At destination':gps.route?Math.ceil(gps.metres)+' m':'Route unavailable'
        :'Case complete'
      if(readout.textContent!==status)readout.textContent=status
      if(lastRevision!==gps.revision)panel.dataset.stage=String(stage)
      samples[head]=performance.now()-start
      head=(head+1)%samples.length;count=Math.min(count+1,samples.length)
      lastX=p.x;lastZ=p.z;lastFace=face;lastRevision=gps.revision;layoutChanged=false
    },
    debug(){
      const ordered=samples.subarray(0,count).slice().sort()
      const p95=ordered[Math.max(0,Math.ceil(count*.95)-1)]??0
      return 'GPS  '+p95.toFixed(3)+' ms P95 / '+count+' draws   route '+gps.revision+'   heading '+Math.round(lastFace*180/Math.PI)+'°'
    }
  }
}
