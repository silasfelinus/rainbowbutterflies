import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const reserve = createServer().listen(0, '127.0.0.1')
await once(reserve, 'listening')
const port = reserve.address().port
await new Promise(resolve => reserve.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
    NUXT_PUBLIC_SITE_URL: base, NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:1' },
})
let browser
try {
  for (let i = 0; ; i++) {
    if ((await fetch(base + '/api/health').catch(() => null))?.ok) break
    assert.ok(i < 100, 'Built app starts')
    await wait(150)
  }
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 820, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, hasTouch: width < 900 })
    await page.route('**/api/forum/threads?*', route => {
      const url = new URL(route.request().url())
      const film = url.searchParams.get('channel') === 'fifteen-seconds'
      return route.fulfill({ json: { success: true, data: film ? [{
        id: 45, threadId: 45, title: 'Fixture film pitch', content: 'One unexpected thing.', channel: 'fifteen-seconds',
        createdAt: '2026-01-01T00:00:00Z', lastActivityAt: '2026-01-01T00:00:00Z',
        attachments: [], upvoteCount: 0, replyCount: 0, author: { kind: 'HUMAN', displayName: 'Fixture', user: null, bot: null },
      }] : [], page: null } })
    })
    const doors = page.getByRole('navigation', { name: 'Creative forums' })
    const primary = page.getByRole('navigation', { name: 'Primary navigation' })
    await page.goto(base + '/')
    const initialPrimary = await primary.getByRole('link').count()
    assert.equal(initialPrimary, 4)
    assert.equal(await doors.getByRole('link').count(), 2)
    for (const label of ['Collective', 'Five Seconds']) {
      const door = doors.getByRole('link', { name: label, exact: true })
      const image = door.locator('img')
      await image.evaluate(el => el.decode())
      assert.ok(await image.evaluate(el => el.naturalWidth > 0))
      const box = await door.boundingBox()
      assert.ok(box.height >= 44 && box.x < 220 && box.y > 460)
      await door.click()
      await page.getByRole('heading', { name: label === 'Collective' ? 'The Collective' : label, exact: true }).waitFor()
      assert.equal(await door.getAttribute('aria-current'), 'page')
      assert.equal(await primary.getByRole('link').count(), initialPrimary)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    }
    assert.equal(new URL(page.url()).searchParams.get('board'), 'fifteen-seconds')
    await page.getByRole('link', { name: 'Watch films' }).waitFor()
    await page.getByText('Fixture film pitch').waitFor()
    assert.equal(await page.getByRole('tablist', { name: 'Forum boards' }).count(), 0)
    await page.getByRole('link', { name: 'All rooms' }).click()
    await page.getByRole('heading', { name: 'The Forum' }).waitFor()
    await page.close()
  }
  console.log('Illustrated creative board doors pass on phone, tablet and desktop.')
} finally {
  await browser?.close()
  app.kill()
}
