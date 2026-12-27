import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function asset(path){
 const data=readFileSync(path)
 assert.equal(data.subarray(0,4).toString(),'glTF')
 assert.equal(data.readUInt32LE(4),2)
 assert.equal(data.readUInt32LE(8),data.length)
 const end=20+data.readUInt32LE(12)
 const json=JSON.parse(data.subarray(20,end))
 function floats(index){
  const a=json.accessors[index],view=json.bufferViews[a.bufferView]
  assert.equal(a.componentType,5126)
  assert.ok(!view.byteStride)
  const values=new Float32Array(data.buffer,data.byteOffset+end+8+(view.byteOffset??0)+(a.byteOffset??0),a.count*Number(a.type.at(-1)))
  assert.ok(values.every(Number.isFinite))
  return values
 }
 for(const m of json.meshes)for(const prim of m.primitives){
  const a=prim.attributes
  const positions=floats(a.POSITION),normals=floats(a.NORMAL),uv=floats(a.TEXCOORD_0)
  assert.equal(positions.length,normals.length)
  assert.equal(positions.length*2,uv.length*3)
  assert.ok(json.materials[prim.material])
  for(let i=0;i<normals.length;i+=3)assert.ok(Math.abs(1-Math.hypot(...normals.subarray(i,i+3)))<.002)
 }
 return {json,floats}
}

test('shopfront has complete UVs, normals, material assignments and an eight-metre span',()=>{
 const {json}=asset('public/models/shopfront.glb')
 const bounds=json.meshes.map(m=>json.accessors[m.primitives[0].attributes.POSITION])
 assert.equal(json.meshes.length,9)
 assert.equal(Math.min(...bounds.map(b=>b.min[0])),-4)
 assert.equal(Math.max(...bounds.map(b=>b.max[0])),4)
 assert.equal(Math.min(...bounds.map(b=>b.min[1])),0)
})
test('fitted character weights sum to one and every primitive has the required streams',()=>{
 const {json,floats}=asset('public/models/meher.glb')
 assert.equal(json.skins[0].joints.length,20)
 assert.ok(json.nodes.some(n=>n.name==='tail'))
 for(const mesh of json.meshes){
  const a=mesh.primitives[0].attributes,w=floats(a.WEIGHTS_0)
  assert.equal(json.accessors[a.JOINTS_0].count,json.accessors[a.POSITION].count)
  assert.equal(w.length,json.accessors[a.POSITION].count*4)
  for(let i=0;i<w.length;i+=4)assert.ok(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<1e-5)
 }
})
