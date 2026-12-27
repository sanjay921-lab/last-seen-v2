import {once} from 'node:events'
process.env.PORT='0'
const server=(await import('./serve.mjs')).default
if(!server.listening)await once(server,'listening')
import {chromium} from 'playwright-core'
import fs from 'node:fs'
fs.mkdirSync('captures',{recursive:true})
const browser=await chromium.launch({channel:process.env.PLAYTEST_CHANNEL??'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('console',m=>console.log(m.type(),m.text().slice(0,350)))
 page.on('pageerror',m=>console.error(m.message,m.stack?.slice(0,350)))
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.waitForSelector('#load',{state:'hidden',timeout:15000})
 console.log(await page.locator('#loadstatus').innerText())
 await page.screenshot({path:'captures/first.png'})
 await page.keyboard.press('F3')
 await page.waitForTimeout(1400)
 console.log(await page.locator('#stats').textContent())
 await page.mouse.move(220,380)
 await page.mouse.down()
 await page.mouse.move(850,385,{steps:6})
 await page.mouse.up()
 await page.waitForTimeout(650)
 await page.screenshot({path:'captures/front.png'})
 await page.keyboard.press('F3')
 await page.keyboard.press('KeyN')
 await page.keyboard.press('KeyR')
 await page.waitForTimeout(800)
 await page.screenshot({path:'captures/night.png'})
}finally{await browser.close();server.close()}
