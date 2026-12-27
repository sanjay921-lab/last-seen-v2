import {chromium} from 'playwright-core'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
process.env.PORT='0'
const server=(await import('./serve.mjs')).default
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({channel:process.env.PLAYTEST_CHANNEL??'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
fs.mkdirSync('captures',{recursive:true})
const wait=ms=>page.waitForTimeout(ms)
const press=k=>page.keyboard.press(k)
const snap=async name=>page.screenshot({path:'captures/'+name+'.png'})
async function drag(dx,dy=0){
 const x=dx<0?1020:190
 await page.mouse.move(x,380);await page.mouse.down()
 await page.mouse.move(x+dx,380+dy,{steps:5})
 await page.mouse.up();await wait(130)
}
const report={errors}
async function load(){
 await page.goto(url)
 await page.waitForSelector('#load',{state:'hidden'})
 await drag(25)
}
async function walkTo(key,axis,goal,run){
 await press('F3')
 if(run)await page.keyboard.down('Shift')
 await page.keyboard.down(key)
 await page.waitForFunction(({axis,goal})=>{
   const m=document.querySelector('#stats').textContent.match(/metres\s+(-?[\d.]+) \/ (-?[\d.]+)/)
   return m&&(axis===1?+m[1]<=goal:+m[2]>=goal)
 },{axis,goal},{timeout:9500})
 const stats=await page.locator('#stats').textContent()
 console.log(stats.split('\n').slice(0,2))
 await page.keyboard.up(key)
 if(run)await page.keyboard.up('Shift')
 await press('F3');await wait(175)
 return stats.split('\n')[1]
}
async function level(){
 await press('F3');await wait(420)
 const info=await page.locator('#stats').textContent()
 await press('F3');await wait(140)
 return +info.match(/water  (\d+)%/)[1]
}
async function still(name,delay){
 const data=await page.evaluate(delay=>new Promise(resolve=>{
  const start=performance.now()
  function frame(t){
   if(t-start>=delay)resolve(document.querySelector('canvas').toDataURL('image/png').split(',')[1])
   else requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }),delay)
 fs.writeFileSync('captures/'+name+'.png',Buffer.from(data,'base64'))
}
try{
 await load()
 await page.evaluate(()=>{
  const stream=document.querySelector('canvas').captureStream(30)
  const rec=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5200000})
  window.blobs=[]
  rec.ondataavailable=e=>blobs.push(e.data)
  rec.start(250)
 })
 await page.keyboard.down('d');await wait(2180);await page.keyboard.up('d')
 await page.keyboard.down('w');await wait(650)
 await page.keyboard.down('Shift')
 await wait(790);await press('Space')
 await still('takeoff',235)
 await wait(720)
 await page.keyboard.up('w')
 await drag(314)
 await page.keyboard.down('a')
 await still('sprint',550)
 await wait(420);await press('Space')
 await still('jump',265)
 await wait(1110)
 await page.keyboard.up('Shift');await wait(1200);await page.keyboard.up('a')
 await wait(400)
 const video=await page.evaluate(()=>new Promise(resolve=>{
  rec.onstop=()=>{
    const r=new FileReader()
    r.onload=()=>resolve(r.result.split(',')[1])
    r.readAsDataURL(new Blob(blobs,{type:'video/webm'}))
  }
  rec.stop()
 }))
 fs.writeFileSync('captures/sprint-jump.webm',Buffer.from(video,'base64'))
 await load()
 await press('r')
 report.early=await level()
 await snap('rain-start')
 assert.ok(report.early<20)
 report.walk=await walkTo('w',2,7.8,false)
 assert.match(report.walk,/2\.65/)
 await drag(-314)
 report.sprint=await walkTo('w',1,-12.6,true)
 assert.match(report.sprint,/6\.80/)
 await snap('dry-interior')
 await press('c')
 await drag(628)
 await snap('rain-doorway')
 await press('c')
 report.middle=await level()
 assert.ok(report.middle>report.early&&report.middle<100)
 await page.keyboard.down('w');await wait(2080);await page.keyboard.up('w')
 await drag(195,88)
 await wait(8400)
 report.full=await level()
 assert.equal(report.full,100)
 await snap('puddles')
 await press('r');await wait(1650)
 report.draining=await level()
 assert.ok(report.draining>75&&report.draining<100)
 await snap('draining')
 const touch=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 await touch.goto(url);await touch.waitForSelector('#load',{state:'hidden'})
 await touch.keyboard.press('F3')
 await touch.tap('#jump')
 await touch.waitForFunction(()=>/lift  0\.[4-9]/.test(document.querySelector('#stats').textContent),null,{timeout:1800})
 await touch.waitForTimeout(800)
 assert.match(await touch.locator('#stats').textContent(),/lift  0\.00/)
 report.touch='jumped and landed'
 assert.deepEqual(errors,[])
 console.log('PASS',report)
}finally{
 fs.writeFileSync('captures/movement.json',JSON.stringify(report,null,2))
 await browser.close();server.close()
}
