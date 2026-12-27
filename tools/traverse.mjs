import {chromium} from 'playwright-core'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
process.env.PORT='0'
const server=(await import('./serve.mjs')).default
if(!server.listening)await once(server,'listening')
const browser=await chromium.launch({channel:process.env.PLAYTEST_CHANNEL??'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.waitForSelector('#load',{state:'hidden'})
 if(process.env.TRAVERSE_HIDE_GPS==='1'){
  await page.locator('#gps').evaluate(node=>{node.hidden=true})
 }
 await page.keyboard.press('F3')
 await page.mouse.move(300,300);await page.mouse.down();await page.mouse.move(325,300);await page.mouse.up()
 await page.evaluate(()=>{
  window.framesMs=[]
  let prev=performance.now()
  function sample(t){
    if(t>prev)framesMs.push(t-prev)
    prev=t;requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 })
 async function snapshot(){
  return page.evaluate(()=>{
   const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
   const times=framesMs.splice(0).sort((a,b)=>a-b)
   return {transferBytes:entries.reduce((n,e)=>n+e.transferSize,0),
     cells:entries.filter(e=>e.name.includes('/world/cells/')).map(e=>[e.name.split('/').pop(),e.transferSize]),
     frameCount:times.length,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],
     avgFps:1000*times.length/times.reduce((n,t)=>n+t,0),
     heap:performance.memory?.usedJSHeapSize,stats:document.querySelector('#stats').textContent}
  })
 }
 const report={errors,browser:browser.version(),gps:process.env.TRAVERSE_HIDE_GPS!=='1'}
 await page.keyboard.down('Shift')
 for(const key of ['w','s']){
  await page.keyboard.down(key)
  await page.waitForFunction(k=>{
    const stats=document.querySelector('#stats').textContent
    const match=stats.match(/metres\s+(-?[\d.]+) \/ (-?[\d.]+)/)
    return match&&(k==='w'?+match[2]>73:+match[2]<-4)
  },key,{timeout:36000})
  await page.keyboard.up(key)
  report[key==='w'?'outbound':'inbound']=await snapshot()
 }
 await page.keyboard.up('Shift')
 assert.deepEqual(errors,[])
 assert.ok(report.outbound.cells.some(c=>c[0].includes('arcade')))
 const returnCells=report.inbound.stats.match(/active  ([^\n]+)/)?.[1].split(', ')??[]
 assert.ok(returnCells.includes('books')&&returnCells.includes('junction'),'return includes both corridor cells')
 fs.writeFileSync(process.env.TRAVERSE_REPORT??'captures/traverse.json',JSON.stringify(report,null,2))
 console.log(report)
}finally{await browser.close();server.close()}
