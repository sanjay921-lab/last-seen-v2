import assert from 'node:assert/strict'
import { once } from 'node:events'
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const target = process.argv[2] === '--dist' ? undefined : process.argv[2]
const output = process.argv[3] ?? 'captures/startup.json'
process.env.PORT = '0'
const server = target ? null : (await import('./serve.mjs')).default
if (server && !server.listening) await once(server, 'listening')
const url = target ?? 'http://127.0.0.1:' + server.address().port
const results = []

async function measure(page, profile, navigate) {
  const messages = new Set(), failures = new Set(), pending = new Set()
  const pathname = url => new URL(url).pathname
  const listeners = {
    console: message => {
      if (['warning', 'error'].includes(message.type()) && messages.size < 18) {
        messages.add(message.type() + ': ' + message.text().slice(0, 1200))
      }
    },
    pageerror: error => { if (messages.size < 18) messages.add(error.stack?.slice(0, 1800) ?? error.message) },
    request: request => pending.add(request),
    requestfinished: request => pending.delete(request),
    requestfailed: request => {
      pending.delete(request)
      failures.add(pathname(request.url()) + ' ' + request.failure()?.errorText)
    },
    response: response => {
      if (response.status() >= 400) failures.add(pathname(response.url()) + ' HTTP ' + response.status())
    }
  }
  for (const [event, listener] of Object.entries(listeners)) page.on(event, listener)
  let navigationError
  try {
    await navigate({ waitUntil: 'commit', timeout: 12000 })
    await page.waitForFunction(() => document.getElementById('load')?.hidden ||
      document.getElementById('load')?.dataset.state === 'error', null, { timeout: 15000 })
  } catch (error) { navigationError = error.message.split('\n')[0] }
  const state = await page.evaluate(() => {
    const canvas = document.querySelector('#world')
    const gl = canvas?.getContext('webgl2')
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info')
    return {
      interactiveMs: Math.round(performance.getEntriesByName('interactive')[0]?.startTime ?? 0) || null,
      elapsedMs: Math.round(performance.now()),
      loadHidden: document.querySelector('#load')?.hidden,
      status: document.querySelector('#loadstatus')?.textContent,
      objective: document.querySelector('#objective')?.textContent,
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER),
      contextLost: gl?.isContextLost(),
      marks: performance.getEntriesByType('mark').map(entry => [entry.name, Math.round(entry.startTime)]),
      controllers: Boolean(navigator.serviceWorker?.controller),
      fallbackShaders: performance.getEntriesByType('resource').filter(entry => /\.fx(?:\?|$)/i.test(entry.name)).map(entry => new URL(entry.name).pathname),
      models: performance.getEntriesByType('resource').filter(entry => entry.name.includes('.glb')).map(entry => [new URL(entry.name).pathname, entry.responseStatus, Math.round(entry.responseEnd)])
    }
  })
  const result = { profile, ...state, navigationError, messages: [...messages], failures: [...failures], pending: [...pending].map(request => pathname(request.url())) }
  if (state.loadHidden) {
    await page.bringToFront()
    await page.locator('#world').click({ position: { x: 300, y: 350 } })
    await page.keyboard.press('F3')
    await page.waitForFunction(() => document.querySelector('#stats')?.textContent.includes('Local metres'))
    const before = (await page.locator('#stats').textContent()).split('\n')[0]
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(previous => document.querySelector('#stats').textContent.split('\n')[0] !== previous,
        before, { timeout: 3500 })
    } catch (error) {
      result.movementError = error.message.split('\n')[0]
    } finally { await page.keyboard.up('w') }
    const after = (await page.locator('#stats').textContent()).split('\n')[0]
    result.moved = before !== after
    result.position = { before, after }
  }
  for (const [event, listener] of Object.entries(listeners)) page.off(event, listener)
  return result
}

try {
  for (const channel of ['chrome', 'msedge']) {
    if (process.env.STARTUP_CHANNEL && process.env.STARTUP_CHANNEL !== channel) continue
    const browser = await chromium.launch({ channel, headless: true })
    try {
      const run = { channel, version: browser.version(), profiles: [] }
      results.push(run)
      const context = await browser.newContext({ viewport: { width: 1536, height: 864 } })
      const page = await context.newPage()
      const record = async (...args) => {
        const result = await measure(...args)
        run.profiles.push(result)
        console.log(channel, result.profile, result.interactiveMs ?? result.status, result.messages[0] ?? '')
      }
      await record(page, 'cold', options => page.goto(url, options))
      await record(page, 'warm', options => page.reload(options))
      if (channel === 'chrome') {
        const cdp = await context.newCDPSession(page)
        await cdp.send('Network.enable')
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
        await record(page, 'cache disabled', options => page.reload(options))
      }
      await context.close()
      const fresh = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      const freshPage = await fresh.newPage()
      await record(freshPage, 'fresh profile', options => freshPage.goto(url, options))
      if (new URL(freshPage.url()).origin === new URL(url).origin) {
        await freshPage.evaluate(() => localStorage.setItem('last-seen:photo-walk:1', JSON.stringify({
          stage: 2, photos: ['data:image/jpeg;base64,/9j/2Q==']
        })))
        await record(freshPage, 'saved stage 2', options => freshPage.reload(options))
      }
      if (process.env.REQUIRE_STARTUP_PASS === '1') {
        for (const result of run.profiles) {
          assert.ok(result.loadHidden && result.moved, result.profile)
          assert.deepEqual(result.failures, [])
          assert.deepEqual(result.fallbackShaders, [])
          assert.deepEqual(result.models.map(([path])=>path).sort(), ['/models/meher.glb', '/models/shopfront.glb'])
        }
        assert.equal(run.profiles.at(-1).objective, 'Photograph the arcade clock')
        if (channel === 'chrome') {
          await freshPage.route('**/models/meher.glb', route => route.abort('failed'))
          const rejected = await measure(freshPage, 'blocked Meher asset', options => freshPage.reload(options))
          run.failureHandling = rejected
          assert.equal(rejected.loadHidden, false)
          assert.match(rejected.status, /Unable to start during Meher and the starting street/)
          assert.ok(rejected.marks.some(([name])=>name==='startup:error'))
        }
      }
      await fresh.close()
    } finally { await browser.close() }
  }
} finally {
  writeFileSync(output, JSON.stringify({ url, results }, null, 2))
  server?.close()
}
