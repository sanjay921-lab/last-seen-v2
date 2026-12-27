import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const load=f=>JSON.parse(readFileSync(f,'utf8'))
const {sectors,candidateJoins}=load('world/sector-index.json')
const {features}=load('world/features.json')
const folder=process.argv[2]??fileURLToPath(new URL('../../docs/references/maps/',import.meta.url))
mkdirSync('tmp/pdfs',{recursive:true})
mkdirSync('captures',{recursive:true})
let pages=''
for(const s of sectors){
 const file='tmp/pdfs/sector'+s.id
 execFileSync('pdftoppm',['-singlefile','-scale-to','900','-png',join(folder,s.source),file])
 const bitmap=readFileSync(file+'.png')
 const width=bitmap.readUInt32BE(16),height=bitmap.readUInt32BE(20)
 const marks=features.filter(f=>f.sector===s.id).map(f=>{
   const c=f.type==='green'?'#298938':f.type==='line'?'#1573da':'#c27905'
   const title='<title>'+f.name+'</title>'
   if(f.type==='point')return '<circle r="6" cx="'+f.points[0][0]+'" cy="'+f.points[0][1]+'" fill="'+c+'">'+title+'</circle>'
   const shape=f.type==='line'?'polyline':'polygon'
   return '<'+shape+' points="'+f.points.map(p=>p.join(',')).join(' ')+'" fill="'+c+'" fill-opacity="'+(shape==='polygon'?.29:0)+'" stroke="'+c+'" stroke-width="3">'+title+'</'+shape+'>'
 }).join('')
 pages+='<section><h2>Sector '+s.id+'</h2><p>'+s.source+' · Page 1 · '+s.confidence+'</p><svg viewBox="0 0 '+width+' '+height+'"><image href="data:image/png;base64,'+bitmap.toString('base64')+'" width="'+width+'" height="'+height+'"/><g><polygon fill="none" stroke="#cc3c38" stroke-width="3" points="'+s.corners.map(p=>p.join(',')).join(' ')+'"/>'+marks+'</g></svg></section>'
}
for(const [a,b] of candidateJoins){
 const aa=sectors.find(s=>s.id===a),bb=sectors.find(s=>s.id===b)
 assert.ok(aa.neighbors.includes(b)&&bb.neighbors.includes(a))
 const side=(s,n)=>'TRBL'[s.neighbors.indexOf(n)]
 console.log('Reciprocal adjacency',a,side(aa,b),'to',b,side(bb,a))
}
writeFileSync('captures/plan-review.html','<!doctype html><meta charset="utf-8"><title>Last Seen · Plan review</title><style>body{max-width:1024px;margin:auto;padding:32px;font:17px/1.4 system-ui;color:#173136;background:#f3eddf}h2{margin-bottom:0}section{margin:48px auto}svg{width:100%}input:not(:checked)~section g{display:none}</style><h1>Last Seen · Plan review</h1><p>Red outlines follow approximate perimeter junctions. Blue lines sample roads. Green and amber mark sites. Each sheet has its own scale and orientation. Hover over a trace to see its name.</p><input id="visible" type="checkbox" checked><label for="visible">Show draft traces</label>'+pages)
