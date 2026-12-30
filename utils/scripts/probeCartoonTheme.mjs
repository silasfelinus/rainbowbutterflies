import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'

const reserve = createServer().listen(0, '127.0.0.1')
await once(reserve, 'listening')
const port = reserve.address().port
await new Promise(resolve => reserve.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
    NUXT_PUBLIC_SITE_URL: base, NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:1' },
})
const engines = [{ engine: chromium, executablePath: process.env.PROBE_CHROMIUM }]
if (process.env.PROBE_WEBKIT) engines.push({ engine: webkit })
try {
  for (let i = 0; !(await fetch(base + '/api/health').catch(() => null))?.ok; i++) {
    assert.ok(i < 100, 'Built app started')
    await delay(100)
  }
  const track = await fetch(base + '/audio/captain-canopy-v1.mp3', { headers: { range: 'bytes=0-1' } })
  assert.equal(track.status, 206)
  assert.match(track.headers.get('content-type') ?? '', /^audio\/mpeg(?:$|;)/)
  assert.equal((await track.arrayBuffer()).byteLength, 2)
  const header = await fetch(base + '/audio/captain-canopy-v1.mp3', { method: 'HEAD' })
  assert.equal(header.status, 200)
  assert.ok(Number(header.headers.get('content-length')) > 150_000)
  const invalid = await fetch(base + '/audio/captain-canopy-v1.mp3', { headers: { range: 'bytes=999999-' } })
  assert.equal(invalid.status, 416)
  for (const { engine, executablePath } of engines) {
    const browser = await engine.launch({ executablePath })
    try {
      for (const mobile of [false, true]) {
        const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 }, hasTouch: mobile, isMobile: mobile })
        await page.setDefaultTimeout(8_000)
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        // A hostile/blocked WebAudio context should be irrelevant to this page.
        await page.addInitScript(mobile => {
          window.AudioContext = window.webkitAudioContext = class { constructor() { throw Error('AudioContext unavailable') } }
          if (mobile) {
            const real = HTMLMediaElement.prototype.play
            let first = true
            HTMLMediaElement.prototype.play = function() {
              if (first && this.src.includes('captain-canopy-v1.mp3')) {
                first = false
                return new Promise((_resolve, reject) => setTimeout(() => reject(new DOMException('Blocked by browser', 'NotAllowedError')), 600))
              }
              return real.call(this)
            }
          }
        }, mobile)
        await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort())
        assert.equal((await page.goto(base + '/malaria/cartoon')).status(), 200)
        const play = page.getByRole('button', { name: 'Play the theme song' })
        const stop = page.getByRole('button', { name: 'Stop' })
        const lyrics = page.locator('.lyrics')
        assert.match(await lyrics.innerText(), /When\s+the\s+sun/)
        assert.equal(await page.locator('audio').evaluate(a => a.paused), true)
        await play.click()
        if (mobile) {
          await page.getByRole('button', { name: 'Loading theme…' }).waitFor()
          assert.equal(await stop.count(), 0)
          assert.equal(await lyrics.locator('.hit').count(), 0)
          await page.getByRole('link', { name: 'open the instrumental track' }).waitFor()
          assert.equal(await stop.count(), 0)
          await page.getByRole('button', { name: 'Retry theme song' }).click()
        }
        await stop.waitFor()
        await page.waitForFunction(() => document.querySelector('audio').currentTime > .4)
        assert.ok(await lyrics.locator('.hit').count())
        await page.getByRole('button', { name: 'Scene 4: Hero!' }).click()
        await page.waitForFunction(() => {
          const media = document.querySelector('audio')
          return !media.paused && media.currentTime > 9.7 && media.currentTime < 12.8
        })
        await page.locator('.panel.sc3').waitFor()
        await stop.click()
        assert.equal(await page.locator('audio').evaluate(a => a.paused), true)
        assert.equal(await lyrics.locator('.hit').count(), 0)
        await play.click()
        await stop.waitFor()
        const before = await page.locator('audio').evaluate(a => a.currentTime)
        assert.ok(before >= 9.6 && before < 11)
        await page.locator('audio').evaluate(a => { a.currentTime = a.duration - .25 })
        await page.getByRole('button', { name: 'Play it again!' }).click()
        await stop.waitFor()
        assert.ok(await page.locator('audio').evaluate(a => a.currentTime < 1.1))
        await page.evaluate(() => { window.__theme = document.querySelector('audio') })
        await page.getByRole('button', { name: 'Random', exact: true }).click()
        await page.waitForURL(url => url.pathname !== '/malaria/cartoon')
        await page.waitForFunction(() => window.__theme.paused)
        assert.deepEqual(errors, [])
        console.log('PASS', engine.name(), mobile ? 'phone and blocked/retry' : 'desktop', 'native clock, cue seek, stop, restart and route cleanup')
        await page.close()
      }
    } finally { await browser.close() }
  }
} finally { app.kill() }

