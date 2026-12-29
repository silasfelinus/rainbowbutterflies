import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const reserve = createServer().listen(0, '127.0.0.1')
await once(reserve, 'listening')
const port = reserve.address().port
await new Promise(resolve => reserve.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production', NUXT_PUBLIC_SITE_URL: base,
    NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:1' },
})
let browser
try {
  for (let i = 0; ; i++) {
    if ((await fetch(base + '/api/health').catch(() => null))?.ok) break
    assert.ok(i < 100, 'Built app starts')
    await wait(150)
  }
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', hasTouch: width === 390 })
    let posts = 0
    await page.route('**/api/mission/pitch-ideas', (route) => { posts++; return route.abort() })
    await page.route('**/api/mission/secret-vibes', (route) => route.fulfill({ json: { success: true, data: { tiles: [] } } }))
    await page.goto(base + '/malaria')
    assert.ok(await page.getByRole('link', { name: /just donate/i }).isVisible())
    await page.getByText('0 of 4 clue spots opened').waitFor()
    let lastClue
    const spots = ['sticky-note', 'wing', 'lantern', 'envelope']
    for (const [i, spot] of spots.entries()) {
      const response = await fetch(base + '/api/mission/secret-vibes/clues/' + spot)
      assert.equal(response.status, 200)
      const { data } = await response.json()
      lastClue = data.clues[0]
      const trigger = page.locator('#clue-' + spot).getByRole('button').first()
      if (width === 390) await trigger.tap()
      else {
        await trigger.focus()
        await page.keyboard.press('Enter')
      }
      await page.getByRole('heading', { name: data.title }).waitFor()
      await page.getByText(`${i + 1} of 4 clue spots opened`).waitFor()
      const open = page.getByRole('link', { name: 'Open vibe: ' + lastClue.phrase })
      assert.equal(await open.getAttribute('href'), lastClue.href)
    }
    await page.getByRole('button', { name: `Try “${lastClue.phrase}”` }).click()
    const input = page.getByRole('textbox', { name: 'Your vibe idea' })
    assert.equal(await input.inputValue(), lastClue.phrase)
    assert.ok(await input.evaluate(el => document.activeElement === el))
    assert.equal(posts, 0, 'opening a clue or filling its phrase never submits an idea')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.getByRole('link', { name: 'Open vibe: ' + lastClue.phrase }).click()
    await page.waitForURL(url => url.pathname + url.search === lastClue.href)
    await page.getByRole('link', { name: 'Clue hunt' }).waitFor()
    assert.equal(await page.locator('[data-testid=malaria-share]').count(), 0)
    assert.equal(posts, 0)
    await page.close()
  }
  console.log('Malaria clue trail: four keyboard/touch spots, read-only links, idea handoff, and no automatic submit.')
} finally {
  await browser?.close()
  app.kill()
}
