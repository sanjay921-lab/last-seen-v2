import assert from 'node:assert/strict'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'

process.env.PORT='0'
const server=(await import('./serve.mjs')).default
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
const channel=process.env.PLAYTEST_CHANNEL??'chrome'
const browser=await chromium.launch({channel,headless:true})
const report={channel,version:browser.version(),layouts:[],errors:[]}

async function start(viewport,touch=false){
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1})
  page.on('pageerror',error=>report.errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text().slice(0,250))})
  await page.goto(url)
  await page.waitForSelector('#load',{state:'hidden'})
  await page.waitForSelector('#gps[data-stage="0"]')
  assert.match(await page.locator('#gps-distance').textContent(),/^\d+ m$/)
  return page
}

async function layout(page,name,capture=true){
  const rectangles=await page.evaluate(()=>{
    const elements=['header','aside','#gps','#mission','#way','#camera','#jump','#stick']
    return elements.flatMap(selector=>{
      const {left,top,right,bottom,width,height}=document.querySelector(selector).getBoundingClientRect()
      return width&&height?[{selector,left,top,right,bottom}]:[]
    })
  })
  const {width,height}=page.viewportSize()
  const gps=rectangles.find(rect=>rect.selector==='#gps')
  assert.ok(gps.left>=0&&gps.left<width*.12&&gps.top>=0&&gps.top<height*.28)
  for(const box of rectangles){
    assert.ok(box.left>=0&&box.top>=0&&box.right<=width&&box.bottom<=height,box.selector+' clipped '+name)
    for(const other of rectangles.slice(rectangles.indexOf(box)+1)){
      const overlap=box.left<other.right&&box.right>other.left&&box.top<other.bottom&&box.bottom>other.top
      assert.equal(overlap,false,box.selector+' overlaps '+other.selector+' in '+name)
    }
  }
  report.layouts.push({name,viewport:{width,height},rectangles})
  if(capture)await page.screenshot({path:'captures/gps-'+channel+'-'+name+'.png'})
}

async function orbit(page,dx){
  await page.mouse.move(450,360);await page.mouse.down()
  await page.mouse.move(450+dx,360,{steps:5})
  await page.mouse.up()
}

try{
  const desktop=await start({width:1280,height:720})
  await layout(desktop,'desktop')
  const map=desktop.locator('#gpsmap')
  const initial=await map.evaluate(canvas=>canvas.toDataURL())
  await orbit(desktop,314)
  await desktop.waitForTimeout(220)
  assert.equal(await map.evaluate(canvas=>canvas.toDataURL()),initial)
  await layout(desktop,'orbited')
  await orbit(desktop,-289)
  await desktop.keyboard.press('F3')
  await desktop.waitForFunction(()=>/route 1\b/.test(document.querySelector('#stats').textContent))
  await desktop.keyboard.down('Shift');await desktop.keyboard.down('s')
  try{
    await desktop.waitForFunction(()=>/route [2-9]\b/.test(document.querySelector('#stats').textContent),null,{timeout:4500})
  }finally{
    await desktop.keyboard.up('s');await desktop.keyboard.up('Shift')
  }
  assert.notEqual(await map.evaluate(canvas=>canvas.toDataURL()),initial)
  report.detour=await desktop.locator('#stats').textContent()
  await desktop.keyboard.press('F3')
  await desktop.keyboard.press('n');await desktop.keyboard.press('r')
  await desktop.waitForTimeout(400)
  await layout(desktop,'night-rain')
  await desktop.setViewportSize({width:1024,height:600})
  await desktop.waitForTimeout(160)
  await layout(desktop,'desktop-resized',false)
  await desktop.close()

  for(const [name,viewport] of [['portrait',{width:390,height:844}],['landscape',{width:740,height:360}]]){
    const touch=await start(viewport,true)
    await layout(touch,name)
    await touch.tap('#camera')
    await touch.waitForSelector('#finder',{state:'visible'})
    assert.ok(await touch.locator('#gps').isHidden())
    await touch.tap('#action')
    await touch.waitForSelector('#gps',{state:'visible'})
    if(name==='portrait'){
      await touch.keyboard.press('F3')
      await touch.tap('#jump')
      await touch.waitForFunction(()=>/lift +0\.[2-9]/.test(document.querySelector('#stats').textContent))
    }
    await touch.close()
  }
  assert.deepEqual(report.errors,[])
  report.result='Passed layout, orbit, detour, weather, photo visibility and touch jump'
  console.log(channel,browser.version(),report.result)
}finally{
  writeFileSync('captures/gps-'+channel+'.json',JSON.stringify(report,null,2))
  await browser.close()
  server.close()
}
