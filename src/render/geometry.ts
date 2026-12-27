import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { Material } from '@babylonjs/core/Materials/material'
import { Color3,Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
export {Color3,Color4,Vector3}
export const v=(x:number,y:number,z:number)=>new Vector3(x,y,z)
export const col=(hex:string)=>Color3.FromHexString('#'+hex)
export function seeded(seed:number) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export type V=Vector3
const palette=new Map<string,Color3>()
function rgb(c:string){if(!palette.has(c))palette.set(c,col(c));return palette.get(c)!}
const up=v(0,1,0)
const tau=2*Math.PI

// Batch the coloured geometry of each rigid object. UVs tile in local metres.
export class Paint {
  pos:number[]=[]; idx:number[]=[]; colors:number[]=[]; normals:number[]=[]; uv:number[]=[]
  face(pts:V[],color:string,out:V,shade=1,fade=0){
    const n=Vector3.Cross(pts[1].subtract(pts[0]),pts[2].subtract(pts[0])).normalize()
    const reverse=Vector3.Dot(n,out)>0
    if(!reverse)n.scaleInPlace(-1)
    const i=this.pos.length/3,c=rgb(color)
    const side=Math.abs(n.x)>.66,flat=Math.abs(n.y)>.65
    for(const p of pts) {
      const k=shade*(1+(p.y-pts[0].y)*fade)
      this.pos.push(p.x,p.y,p.z); this.normals.push(n.x,n.y,n.z)
      this.colors.push(c.r*k,c.g*k,c.b*k,1)
      this.uv.push((side?p.z:p.x)*.38,(flat?p.z:p.y)*.38)
    }
    for(let j=2;j<pts.length;j++)this.idx.push(i,i+j-(reverse?0:1),i+j-(reverse?1:0))
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,tilt=0,shade=1){
    const mid=v(x,y,z),a=Math.cos(tilt),s=Math.sin(tilt)
    const corners:V[]=[]
    for(let i=0;i<8;i++){
      const X=(i&1?1:-1)*w/2,Y=(i&2?1:-1)*h/2,Z=(i&4?1:-1)*d/2
      corners.push(v(x+X,y+a*Y-s*Z,z+s*Y+a*Z))
    }
    for(const ids of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]]){
      const p=ids.map(i=>corners[i])
      this.face(p,c,p[0].add(p[2]).scale(.5).subtract(mid),shade,h>1?.023:0)
    }
  }
  rod(a:V,b:V,r:number,c:string,end=r,n=7){
    const dir=b.subtract(a).normalize()
    const u=Vector3.Cross(dir, Math.abs(dir.y)>.94?v(1,0,0):up).normalize()
    const q=Vector3.Cross(dir,u)
    const start=[],finish=[]
    for(let i=0;i<n;i++){
      const t=tau*i/n,off=u.scale(Math.cos(t)).add(q.scale(Math.sin(t)))
      start.push(a.add(off.scale(r)));finish.push(b.add(off.scale(end)))
    }
    this.face(start,c,dir.negate())
    this.face(finish,c,dir)
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      this.face([start[i],start[j],finish[j],finish[i]],c,start[i].subtract(a))
    }
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:string,n=9,rings=5,noise=0,rand=Math.random){
    const mid=v(x,y,z)
    let prev:V[]=[]
    for(let j=0;j<=rings;j++){
      const a=j/rings*Math.PI,points=[]
      for(let i=0;i<n;i++){
        const t=tau*(i+j*.4)/n,k=1+noise*(rand()-.5)
        points.push(v(x+w*k*Math.sin(a)*Math.cos(t),y-h*Math.cos(a)*k,z+d*k*Math.sin(a)*Math.sin(t)))
      }
      if(j>0)for(let i=0;i<n;i++){
        const l=(i+1)%n
        const tris=[]
        if(j>1)tris.push([prev[i],prev[l],points[i]])
        if(j<rings)tris.push([points[l],points[i],prev[l]])
        for(const tri of tris)this.face(tri,c,tri[0].subtract(mid),.86+.21*j/rings+noise*(rand()-.5)*.42)
      }
      prev=points
    }
  }
  mesh(name:string,material:Material){
    const m=new Mesh(name,material.getScene())
    const data=new VertexData()
    data.positions=this.pos; data.indices=this.idx; data.normals=this.normals; data.colors=this.colors; data.uvs=this.uv
    data.applyToMesh(m)
    m.material=material;m.receiveShadows=true;m.isPickable=false
    return m
  }
}
