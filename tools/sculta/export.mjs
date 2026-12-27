import fs from 'node:fs'
const module = new WebAssembly.Module(fs.readFileSync('tmp/sculta.wasm'))
if (WebAssembly.Module.imports(module).length) throw Error('Expected standalone WASM')
const w = new WebAssembly.Instance(module, {}).exports
const session = w.sculta_session_new()
function call(fn, ...args) {
  fn(session, ...args)
  const data = Buffer.from(new Uint8Array(w.memory.buffer,w.sculta_result_ptr(),w.sculta_result_len()))
  if(w.sculta_result_is_err()) throw Error(data.toString())
  return data
}
const src = fs.readFileSync('tools/sculta/shopfront.sculta')
const ptr = w.sculta_alloc(src.length)
new Uint8Array(w.memory.buffer,ptr,src.length).set(src)
console.log(call(w.sculta_session_eval,ptr,src.length,0,1).toString().slice(0,650))
console.log(call(w.sculta_session_lint,0).toString().slice(0,900))
const glb = call(w.sculta_session_export_scene)
const manifest = JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
for(const mesh of manifest.meshes) for(const prim of mesh.primitives) {
  for(const entry of ['POSITION','TEXCOORD_0','NORMAL']) if(!(entry in prim.attributes)) throw Error(entry)
}
fs.mkdirSync('public/models',{recursive:true})
fs.writeFileSync('public/models/shopfront.glb',glb)
fs.writeFileSync('tools/sculta/shopfront.png',call(w.sculta_session_export_scene_png,640))
console.log(glb.length, manifest.meshes.length, manifest.materials.length)
