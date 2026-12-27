import {createServer} from 'node:http'
import {readFileSync,statSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import {gzipSync} from 'node:zlib'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.svg':'image/svg+xml','.json':'application/json'}
const dir=resolve('dist')
const cache=new Map()
const server=createServer((req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname
    const path=resolve(dir,'.'+(pathname==='/'?'/index.html':pathname))
    if(!path.startsWith(dir+sep)||!types[extname(path)])throw Error()
    const zip=/gzip/.test(req.headers['accept-encoding']??'')
    const key=path+zip
    const mtime=statSync(path).mtimeMs
    if(cache.get(key)?.mtime!==mtime){
      const raw=readFileSync(path)
      cache.set(key,{mtime,bytes:zip?gzipSync(raw):raw})
    }
    const {bytes}=cache.get(key)
    const etag='"'+mtime+'-'+bytes.length+'"'
    if(req.headers['if-none-match']===etag&&extname(path)!=='.html'){
      res.writeHead(304,{'ETag':etag,'Vary':'Accept-Encoding'})
      res.end()
      return
    }
    res.writeHead(200,{'Content-Type':types[extname(path)],'Content-Length':bytes.length,
      'Cache-Control':extname(path)==='.html'?'no-store':path.includes(sep+'assets'+sep)?'private, max-age=3600':'private, no-cache',
      'ETag':etag,
      'Vary':'Accept-Encoding',...(zip?{'Content-Encoding':'gzip'}:{})})
    res.end(bytes)
  }catch{res.writeHead(404);res.end()}
})
const host=process.env.HOST||'127.0.0.1'
server.listen(Number(process.env.PORT||4173),host,()=>console.log('Last Seen at http://'+host+':'+server.address().port))
export default server
