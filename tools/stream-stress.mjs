import assert from 'node:assert/strict'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'

process.env.PORT='0'
const server=(await import('./serve.mjs')).default
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/?streamProbe=1'
const channel=process.env.PLAYTEST_CHANNEL??'chrome'
const mode=process.argv[2]??'normal'
const browser=await chromium.launch({channel,headless:true})
const report={channel,version:browser.version(),mode,errors:[],resources:{}}
const scope='captures/stream-'+channel+'-'+mode
const ordinary={viewport:{width:1280,height:720}}
const context=await browser.newContext(mode==='touch'
  ?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}:ordinary)
const page=await context.newPage()
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))report.errors.push(m.text().slice(0,500))})
page.on('request',r=>{
  const path=new URL(r.url()).pathname
  if(path.startsWith('/world/'))report.resources[path]=(report.resources[path]??0)+1
})
const measure=()=>page.evaluate(()=>window.streamProbe())
const wait=ms=>page.waitForTimeout(ms)
const sceneReady=()=>page.waitForSelector('#load',{state:'hidden',timeout:20000})
async function faceNorth(){
  await page.mouse.move(500,390);await page.mouse.down()
  await page.mouse.move(525,390);await page.mouse.up()
}
async function walk(key,axis,goal,sign,jumpAt){
  await page.keyboard.down('Shift');await page.keyboard.down(key)
  const reach=threshold=>page.waitForFunction(({axis,sign,threshold})=>
    (window.streamProbe(false).point[axis]-threshold)*sign>=0,
  {axis,sign,threshold},{timeout:15500})
  try{
    if(jumpAt!==undefined){await reach(jumpAt);await page.keyboard.press('Space')}
    await reach(goal)
  }finally{
    await page.keyboard.up(key);await page.keyboard.up('Shift')
  }
}
function distribution(samples){
  const values=[...samples].sort((a,b)=>a-b)
  const at=q=>+values[Math.ceil(values.length*q)-1]?.toFixed(3)||0
  return {n:values.length,min:values.length?+values[0].toFixed(3):0,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
}
async function startFrames(){
  await page.evaluate(()=>{
    window.frames=[]
    let previous
    function loop(t){
      const p=window.streamProbe(false)
      if(previous&&t>previous.t)window.frames.push({
        t,ms:t-previous.t,from:previous.p.at,at:p.at,x:p.point.x,z:p.point.z,
        air:!p.grounded,y:p.y,floor:p.floor,speed:p.speed
      })
      previous={t,p};requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  })
}
async function summarizeFrames(events=[]){
  const {frames,rainAt}=await page.evaluate(()=>({frames:window.frames,rainAt:window.streamRainAt??Infinity}))
  const around=stage=>distribution(frames.filter(frame=>events.some(event=>
    event.stage===stage&&event.ms>=frame.t-frame.ms-8&&event.ms<=frame.t+8)).map(frame=>frame.ms))
  return {
    all:distribution(frames.map(f=>f.ms)),
    dry:distribution(frames.filter(f=>f.t<rainAt).map(f=>f.ms)),
    rain:distribution(frames.filter(f=>f.t>=rainAt).map(f=>f.ms)),
    sprinting:distribution(frames.filter(f=>f.speed>6.6).map(f=>f.ms)),
    seams:distribution(frames.filter(f=>f.from!==f.at).map(f=>f.ms)),
    nearInstantiation:around('instantiated'),
    nearDisposal:around('unloaded'),
    observedCrossings:frames.filter(f=>f.from&&f.at&&f.from!==f.at),
    airborneCrossings:frames.filter(f=>f.air&&f.from&&f.at&&f.from!==f.at).length,
    unsupported:frames.filter(f=>!f.at||f.y<f.floor-.03||Math.abs(f.y)>1.5).length
  }
}
async function dataAtRest(){
  const sample=await measure()
  return {mesh:sample.meshes,tex:sample.textures,mat:sample.materials,cache:sample.assetCache.bytes,
    active:sample.active,retained:sample.retained,disposals:sample.disposals,draws:sample.draws,triangles:sample.triangles,
    heap:await page.evaluate(()=>performance.memory?.usedJSHeapSize)}
}
async function transfers(){
  return page.evaluate(()=>{
    const ready=performance.getEntriesByName('interactive')[0].startTime
    const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    return {readyMs:Math.round(ready),
      first:entries.filter(item=>item.responseEnd<=ready).reduce((sum,item)=>sum+item.transferSize,0),
      cumulative:entries.reduce((sum,item)=>sum+item.transferSize,0)}
  })
}

let releaseDelay
try{
  if(mode==='fault'){
    const pending=new Promise(resolve=>{releaseDelay=resolve})
    let firstEntry=true,firstTurn=true
    await page.route('**/world/cells/lane-entry.json?*',route=>{
      if(!firstEntry)return route.continue()
      firstEntry=false
      return route.abort('failed')
    })
    await page.route('**/world/cells/lane-turn.json?*',async route=>{
      if(firstTurn){firstTurn=false;await pending}
      await route.continue().catch(()=>{})
    })
  }
  await page.goto(url)
  await sceneReady()
  report.cold=await transfers()
  report.renderer=await page.evaluate(()=>{
    const gl=document.querySelector('#world').getContext('webgl2')
    const info=gl?.getExtension('WEBGL_debug_renderer_info')
    return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER)
  })
  let faultSave
  if(mode==='connection'){
    await faceNorth()
    await walk('w','z',25.85,1)
    await walk('d','x',5.6,1)
    await page.mouse.move(450,370);await page.mouse.down()
    await page.mouse.move(764,370,{steps:5});await page.mouse.up()
    await wait(350)
    await page.screenshot({path:scope+'-junction.png'})
    await walk('w','x',19.5,1)
    await wait(350)
    await page.screenshot({path:scope+'-lane.png'})
    report.connection=await measure()
    assert.equal(report.connection.at,'lane-entry')
  }else if(mode==='touch'){
    const stick=await page.locator('#stick').boundingBox()
    const session=await context.newCDPSession(page)
    const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    const x=stick.x+stick.width/2,y=stick.y+stick.height/2
    await touch('touchStart',[{x,y}])
    await touch('touchMove',[{x,y:y-48}])
    await page.waitForFunction(()=>window.streamProbe(false).at==='junction',null,{timeout:6000})
    await touch('touchEnd',[])
    await page.tap('#jump')
    await page.waitForFunction(()=>!window.streamProbe(false).grounded)
    await page.waitForFunction(()=>window.streamProbe(false).grounded)
    report.touch=await measure()
    await page.screenshot({path:scope+'.png'})
  }else{
    if(mode==='fault'){
      faultSave=await page.evaluate(()=>{
        const photo=document.querySelector('#world').toDataURL('image/jpeg',.35)
        const value=JSON.stringify({stage:2,photos:[photo]})
        localStorage.setItem('last-seen:photo-walk:1',value)
        return value
      })
      await page.reload();await sceneReady()
      await page.waitForSelector('#gps[data-stage="2"]')
    }else await faceNorth()
    await startFrames()
    if(mode==='fault')await walk('s','z',25.85,-1)
    else await walk('w','z',25.85,1)
    if(mode==='fault'){
      await walk('d','x',35,1,24.45)
      report.late=await measure()
      assert.ok(report.late.events.some(e=>e.id==='lane-turn'&&e.stage==='cross'&&!e.detail.endsWith('/ active')))
      assert.ok(report.late.events.some(e=>e.id==='lane-entry'&&e.stage==='failed'))
      await page.screenshot({path:scope+'-fallback.png'})
      await walk('a','x',-6.9,-1,27.65)
      await page.waitForFunction(()=>window.streamProbe().events.some(e=>e.id==='lane-turn'&&e.stage==='cancelled'))
      releaseDelay()
      report.cancelled=await measure()
      assert.ok(!report.cancelled.events.some(e=>e.id==='lane-turn'&&e.stage==='active'))
      await walk('d','x',38,1)
      await page.waitForFunction(()=>window.streamProbe().collisionOwners.includes('lane-turn'))
      report.recovery=await measure()
      assert.ok(report.recovery.active.includes('lane-turn'))
      assert.equal(report.recovery.stage,2)
      assert.equal(report.recovery.photos,1)
      assert.equal(report.recovery.gpsStage,'2')
      assert.equal(await page.evaluate(()=>localStorage.getItem('last-seen:photo-walk:1')),faultSave)
    }else{
      report.samples=[]
      for(let loop=0;loop<4;loop++){
        if(loop===2){
          await page.keyboard.press('r')
          await page.evaluate(()=>{window.streamRainAt=performance.now()})
        }
        await walk('d','x',41.7,1,loop%2===0?8.4:24.45)
        const end=await measure()
        assert.equal(end.at,'lane-turn')
        assert.ok(end.pinned.includes(end.at)&&end.active.includes(end.at))
        assert.ok(end.collisionOwners.includes('lane-turn'))
        assert.equal(end.stage,0);assert.equal(end.gpsStage,'0')
        if(loop===0||loop===2)await page.screenshot({path:scope+(loop===0?'-turn':'-rain')+'.png'})
        await walk('a','x',-6.9,-1,27.65)
        await walk('w','z',65,1)
        await page.waitForFunction(()=>!window.streamProbe().active.some(id=>id.startsWith('lane'))
          &&!window.streamProbe().retained.some(id=>id.startsWith('lane')))
        await wait(350)
        report.samples.push(await dataAtRest())
        if(loop===0)await page.screenshot({path:scope+'-returned.png'})
        await walk('s','z',25.85,-1)
      }
      report.stress=await measure()
      assert.ok(report.stress.crossings>=24&&report.stress.disposals>=8)
      assert.equal(report.resources['/world/assets/lane-kit.json'],1)
      for(const id of ['lane-entry','lane-turn'])assert.equal(report.resources['/world/cells/'+id+'.json'],1)
      report.traversalRequests={...report.resources}
      for(const name of ['mesh','tex','mat','cache']){
        const values=report.samples.map(s=>s[name])
        assert.equal(Math.max(...values),Math.min(...values),name+' returned to a different count')
      }
      assert.equal(report.stress.raining,true);assert.ok(report.stress.water>.95)
      report.transfer=await transfers()
      report.frames=await summarizeFrames(report.stress.events)
      assert.ok(report.frames.airborneCrossings>=4)
      assert.equal(report.frames.unsupported,0)
      const lead=report.stress.events.filter(e=>e.stage==='cross'&&e.id.startsWith('lane'))
      report.laneCrossings={active:lead.filter(e=>e.detail.endsWith('/ active')).length,total:lead.length,
        secondsOfDetailLead:distribution(lead.filter(e=>e.elapsed!==undefined).map(e=>e.elapsed/1000))}

      const saved=await page.evaluate(()=>{
        const photo=document.querySelector('#world').toDataURL('image/jpeg',.35)
        const value=JSON.stringify({stage:2,photos:[photo]})
        localStorage.setItem('last-seen:photo-walk:1',value)
        return value
      })
      await page.reload();await sceneReady()
      await page.waitForSelector('#gps[data-stage="2"]')
      const resumed=await measure()
      assert.equal(resumed.stage,2);assert.equal(resumed.photos,1)
      assert.equal(await page.evaluate(()=>localStorage.getItem('last-seen:photo-walk:1')),saved)
      report.warm=await transfers()
    }
    if(mode==='fault'){
      report.frames=await summarizeFrames(report.recovery.events)
      assert.equal(report.frames.unsupported,0)
      assert.ok(report.frames.airborneCrossings>=1)
    }
  }
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log(channel,mode,report.frames?.all??report.touch?.at??report.connection?.at,
    report.stress?.crossings??report.recovery?.active??'')
}finally{
  releaseDelay?.()
  writeFileSync(scope+'.json',JSON.stringify(report,null,2))
  await browser.close();server.close()
}
