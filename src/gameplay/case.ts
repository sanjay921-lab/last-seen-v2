import {clearFraction,distance} from '../world/layout.ts'
import type {Point} from '../world/layout.ts'
export const subjects=[
  {x:-14.35,z:8.79,y:1.42,range:2.32,title:'Find the film envelope',hint:'Look inside Noor Photo on the left.',name:'Film envelope',note:'Two frames are missing. A pencil note reads “Yellow scooter. Past the crossing, by the tea cart.”'},
  {x:5.9,z:35,y:.92,range:10,title:'Photograph the yellow scooter',hint:'Across the junction, by the tea cart.',name:'Yellow scooter',note:'There’s a folded receipt on the seat. On the back someone wrote “Meet under the arcade clock.”'},
  {x:-9.15,z:60,y:5.7,range:17,title:'Photograph the arcade clock',hint:'Continue past the tea cart. Look up on the left.',name:'Arcade clock',note:'The clock reads 6:10. Both frames are back in the sequence. The rest of the roll is blank.'}
]
export type RecordBook={photos:string[],stage:number}
export const fresh=():RecordBook=>({photos:[],stage:0})
export function readBook(raw:string|null):RecordBook{
  try{
    const b=JSON.parse(raw??'null')
    if(b && Number.isInteger(b.stage)&&b.stage>=0&&b.stage<=subjects.length&&
       Array.isArray(b.photos)&&b.photos.length===Math.max(b.stage-1,0)&&
       b.photos.every((p:unknown)=>typeof p==='string'&&p.startsWith('data:image/jpeg;base64,')))return b
  }catch{/* Corrupt local save. */}
  return fresh()
}
export function reachable(stage:number,p:Point){
  const target=subjects[stage]
  if(!target || distance(p,target)>target.range)return false
  if(stage===0)return p.x<-10 && p.z>5 && p.z<11
  return clearFraction(p,target,1.5)>.99 && distance(p,target)>(stage===2?4.42:1)
}
export function investigate(book:RecordBook,p:Point,framed=false,photo=''){
  if(!reachable(book.stage,p))return false
  if(book.stage>0){
    if(!framed||!photo.startsWith('data:image/jpeg;base64,'))return false
    book.photos.push(photo)
  }
  book.stage++
  return true
}
