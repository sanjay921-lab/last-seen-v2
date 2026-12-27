import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
process.env.PORT='0'
const server=(await import('./serve.mjs')).default
if(!server.listening)await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const folder='captures/'
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:process.env.PLAYTEST_CHANNEL??'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
const errors=[]
const report={chrome:browser.version(),channel:process.env.PLAYTEST_CHANNEL??'chrome',resolution:'1280x720',errors}
const attach=page=>{
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
}
const page=await browser.newPage({viewport:{width:1280,height:720}})
attach(page)
const shot=async name=>{await page.waitForTimeout(230);await page.screenshot({path:folder+name+'.png'})}
const press=async key=>page.keyboard.press(key)
const ready=async p=>{
 await p.waitForSelector('#load',{state:'hidden',timeout:30000})
 return p.evaluate(()=>{
  const cutoff=performance.getEntriesByName('interactive')[0].startTime
  const resources=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(r=>r.responseEnd<=cutoff)
  const gl=document.querySelector('canvas').getContext('webgl2')
  const dbg=gl.getExtension('WEBGL_debug_renderer_info')
  return {renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'undisclosed',interactiveMs:Math.round(cutoff),
    transferBytes:resources.reduce((n,r)=>n+r.transferSize,0),bodyBytes:resources.reduce((n,r)=>n+r.encodedBodySize,0),
    requests:resources.map(r=>[r.name.split('/').pop(),r.transferSize])}
 })
}
const times=async p=>p.evaluate(()=>new Promise(resolve=>{
 let prev,ms=[]
 function frame(t){
  if(prev!==undefined&&t>prev)ms.push(t-prev)
  prev=t
  if(ms.length<160)return requestAnimationFrame(frame)
  const mean=ms.reduce((a,b)=>a+b,0)/ms.length
  ms.sort((a,b)=>a-b)
  resolve({frames:ms.length,averageFps:Math.round(1000/mean*10)/10,p50:ms[80].toFixed(1),p95:ms[152].toFixed(1),jsHeap:performance.memory?.usedJSHeapSize})
 }
 requestAnimationFrame(frame)
}))
const stats=()=>page.locator('#stats').textContent()
const show=async ()=>{if(!await page.locator('#stats').isVisible())await press('F3');await page.waitForTimeout(230)}
const hide=async ()=>{if(await page.locator('#stats').isVisible())await press('F3')}
async function walk(key,axis,value,more=true,sprint=true){
 await show()
 if(sprint)await page.keyboard.down('Shift')
 await page.keyboard.down(key)
 try{
  await page.waitForFunction(({axis,value,more})=>{
   const m=document.querySelector('#stats').textContent.match(/metres\s+(-?[\d.]+) \/ (-?[\d.]+)/)
   return m&&(more?+m[axis]>=value:+m[axis]<=value)
  },{axis,value,more},{timeout:23000})
 } finally {
  await page.keyboard.up(key)
  if(sprint)await page.keyboard.up('Shift')
  console.log(key,(await stats()).split('\n')[0])
  await hide()
 }
}
async function drag(dx,dy=0){
 const x=dx>0?165:1110
 await page.mouse.move(x,365)
 await page.mouse.down()
 await page.mouse.move(x+dx,365+dy,{steps:5})
 await page.mouse.up()
 await page.waitForTimeout(145)
}
const verifyNotes=async expected=>{
 await page.waitForSelector('#paper[open]',{timeout:2500})
 assert.equal(await page.locator('#pages article').count(),expected)
 await press('Escape')
}
const verifyGPS=async stage=>{
 await page.waitForSelector('#gps[data-stage="'+stage+'"]',{state:'visible',timeout:2500})
 const display=await page.locator('#gps-distance').textContent()
 assert.match(display,stage===3?/Case complete/:/^(\d+ m|At destination)$/)
}
try{
 await page.goto(host)
 report.cold=await ready(page)
 await verifyGPS(0)
 await shot('street')
 report.stationary=await times(page)
 await page.reload()
 report.warm=await ready(page)
 console.log('load',report.cold.transferBytes,report.warm.transferBytes,report.stationary)
 await drag(25)
 await page.evaluate(()=>{
  const c=document.querySelector('canvas')
  const stream=c.captureStream(30),r=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3500000})
  window.blobs=[]
  r.ondataavailable=e=>blobs.push(e.data)
  r.start(500)
  window.began=performance.now()
 })
 await walk('w',2,7.8,true,false)
 await drag(-314)
 await shot('shop')
 await walk('w',1,-12.75,false,false)
 await shot('counter')
 await page.waitForFunction(()=>performance.now()-began>=10100)
 const recording=await page.evaluate(()=>new Promise(resolve=>{
  rec.onstop=()=>{
   const r=new FileReader()
   r.onload=()=>resolve(r.result.split(',')[1])
   r.readAsDataURL(new Blob(blobs,{type:'video/webm'}))
  }
  rec.stop()
 }))
 fs.writeFileSync(folder+'walk.webm',Buffer.from(recording,'base64'))
 await press('e')
 await verifyNotes(1)
 await verifyGPS(1)
 await walk('s',1,-7.55)
 await drag(314)
 const moving=times(page)
 await walk('w',2,25.7)
 report.moving=await moving
 await shot('crossing')
 await walk('d',1,3.55)
 await walk('w',2,31.4)
 await press('e')
 await page.waitForSelector('#finder.good',{timeout:2000})
 assert.ok(await page.locator('#gps').isHidden())
 await shot('focus')
 await press('e')
 await verifyNotes(2)
 await page.reload()
 await ready(page)
 assert.match(await page.locator('#objective').textContent(),/clock/)
 await verifyGPS(2)
 await walk('w',2,59.65)
 await walk('a',1,-1.2,false)
 await press('e')
 await page.waitForSelector('#finder.good',{timeout:2000})
 await shot('clock')
 await press('e')
 await page.waitForSelector('#paper[open]')
 await shot('evidence')
 assert.equal(await page.locator('#pages article img').count(),2)
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('article img')).every(img=>img.naturalWidth===480))
 await verifyNotes(3)
 await verifyGPS(3)
 await drag(Math.round(Math.atan2(7.95,0.2)*200),115)
 await walk('s',2,11,false)
 await show()
 report.returnTrip=await stats()
 const returnCells=report.returnTrip.match(/active  ([^\n]+)/)?.[1].split(', ')??[]
 assert.ok(returnCells.includes('books')&&returnCells.includes('junction'),'return includes both corridor cells')
 await hide()
 await press('n');await press('r')
 await shot('night')
 await page.reload()
 await ready(page)
 assert.match(await page.locator('#count').textContent(),/complete/)
 await press('j');await page.click('#again')
 assert.match(await page.locator('#objective').textContent(),/envelope/)
 await verifyGPS(0)
 report.gps='All three objectives, photo mode, saved reload, completion and restart passed'
 report.case='completed, persisted, restarted'
 await drag(628)
 await shot('front')
 await page.mouse.wheel(0,-200)
 await page.mouse.wheel(0,-200)
 await page.mouse.wheel(0,-200)
 await page.mouse.wheel(0,-200)
 await page.mouse.wheel(0,-200)
 await drag(0,-101)
 await shot('portrait')
 await drag(0,101)
 for(let i=0;i<5;i++)await page.mouse.wheel(0,200)
 await drag(-314)
 await shot('side')
 await page.close()
 const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true})
 attach(phone)
 const session=await phone.context().newCDPSession(phone)
 await session.send('Network.enable')
 await session.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1250000,uploadThroughput:500000})
 await phone.goto(host)
 report.throttledMobileViewport=await ready(phone)
 report.mobileViewport=await times(phone)
 await phone.screenshot({path:folder+'touch.png'})
 await phone.tap('#camera')
 assert.ok(await phone.locator('#finder').isVisible())
 await phone.tap('#action')
 assert.ok(await phone.locator('#finder').isHidden())
 const stick=await phone.locator('#stick').boundingBox()
 const touch=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:stick.x+56,y:stick.y+y}]:[]})
 await touch('touchStart',56)
 await touch('touchMove',10)
 await phone.waitForTimeout(1450)
 await touch('touchEnd')
 const marker=await phone.locator('#way b').textContent()
 assert.ok(parseInt(marker)<13,'touch stick moved the player')
 report.touch='camera and movement passed'
 if(fs.existsSync(folder+'plan-review.html')){
   const plans=await browser.newPage({viewport:{width:1080,height:920}})
   await plans.goto(pathToFileURL(folder+'plan-review.html').href)
   assert.equal(await plans.locator('svg').count(),5)
   await plans.locator('section').last().screenshot({path:folder+'sector-17-review.png'})
 }
 assert.deepEqual(errors,[])
 console.log('PASS',report.case,report.moving,report.mobileViewport)
} catch(error){
 if(!page.isClosed()){console.log(await stats());await shot('failure')}
 console.error(error);process.exitCode=1
} finally {
 fs.writeFileSync(process.env.PLAYTEST_REPORT??folder+'playtest.json',JSON.stringify(report,null,2))
 await browser.close()
 server.close()
}
