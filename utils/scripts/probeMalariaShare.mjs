import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'
import { malariaVibes } from '../../app/data/malariaVibes.ts'
import { MALARIA_STAGES } from '../malariaProgressRules.ts'

const reserve = createServer().listen(0, '127.0.0.1')
await once(reserve, 'listening')
const port = reserve.address().port
await new Promise(resolve => reserve.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: {
    ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
    NUXT_PUBLIC_SITE_URL: base, NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:1',
  },
})
let browser
try {
  for (let i = 0; !(await fetch(base + '/api/health').catch(() => null))?.ok; i++) {
    assert.ok(i < 100, 'Built app started')
    await delay(100)
  }
  const crawler = { headers: { 'user-agent': 'facebookexternalhit/1.1' } }
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await page.goto(base + '/malaria/sarcastic')
  const hashes = new Set()
  const cards = [
    ...malariaVibes,
    ...MALARIA_STAGES.slice(1).flat().map(slug => ({ slug, later: true })),
  ]
  assert.equal(cards.length, 120)
  for (const vibe of cards) {
    const route = base + '/malaria/' + vibe.slug
    const html = await fetch(route, crawler)
    assert.equal(html.status, 200)
    const body = await html.text()
    const expectedImage = base + '/share/against-malaria/' + (vibe.later ? 'v1/' : '') + vibe.slug + '.jpg'
    assert.ok(body.includes('<meta property="og:image" content="' + expectedImage + '">'), vibe.slug)
    assert.match(body, /<meta name="twitter:card" content="summary_large_image">/)
    if (vibe.slug === 'sarcastic') {
      assert.match(body, /<meta property="og:title" content="Against Malaria, but make it sarcastic \u{1f644}">/u)
    }
    if (vibe.slug === 'western' || vibe.slug === 'fine-dining') {
      const title = vibe.slug === 'western' ? 'wild west' : 'fine dining'
      assert.ok(body.includes('<meta property="og:title" content="Against Malaria, but make it ' + title + ' '), vibe.slug)
      assert.ok(body.includes('<link rel="canonical" href="' + route + '">'), vibe.slug)
    }
    const image = await fetch(expectedImage, crawler)
    assert.equal(image.status, 200)
    assert.match(image.headers.get('content-type') ?? '', /^image\/jpeg(?:$|;)/)
    const bytes = Buffer.from(await image.arrayBuffer())
    assert.ok(bytes.length > 8_000 && bytes.length < 230_000)
    hashes.add(createHash('sha256').update(bytes).digest('hex'))
    const dimensions = await page.evaluate(async src => {
      const img = new Image()
      img.src = src
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    }, expectedImage)
    assert.deepEqual(dimensions, [1200, 630])
  }
  assert.equal(hashes.size, cards.length)
  assert.equal((await fetch(base + "/share/against-malaria/v1/club-invitation.jpg", crawler)).status, 404)
  const unmatched = await fetch(base + '/share/against-malaria/not-a-pitch.jpg', crawler)
  assert.equal(unmatched.status, 404)
  await page.getByTestId('malaria-share').click()
  const dialog = page.getByRole('dialog', { name: 'Send this vibe to someone' })
  for (const label of ['Bluesky', 'X', 'Facebook', 'Reddit', 'WhatsApp', 'LinkedIn', 'Email']) {
    const target = dialog.getByRole('link', { name: label, exact: true })
    assert.ok(await target.isVisible(), label)
    assert.equal(await target.locator('svg path').count(), 1, label)
    assert.ok((await target.boundingBox()).height >= 44, label)
  }
  const fb = new URL(await dialog.getByRole('link', { name: 'Facebook' }).getAttribute('href'))
  assert.equal(fb.origin, 'https://www.facebook.com')
  assert.equal(new URL(fb.searchParams.get('u')).pathname, '/malaria/sarcastic')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await dialog.getByRole('button', { name: 'Close sharing' }).click()
  assert.equal(await dialog.count(), 0)
  console.log('Public Malaria covers: crawler image/size for ' + hashes.size + ' pitches and 7 illustrated mobile destinations.')
} finally {
  await browser?.close()
  app.kill()
}
