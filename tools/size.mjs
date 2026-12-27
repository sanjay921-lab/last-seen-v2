import {readdirSync, readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const files=readdirSync('dist',{recursive:true}).filter(f=>/\.(js|css|html|svg|glb|json)$/.test(f))
const list=files.map(f=>[f,gzipSync(readFileSync('dist/'+f)).length])
list.sort((a,b)=>b[1]-a[1])
console.table(Object.fromEntries(list.slice(0,8)))
console.log('All output including lazy chunks, gzip bytes:',list.reduce((tot,[,n])=>tot+n,0))
