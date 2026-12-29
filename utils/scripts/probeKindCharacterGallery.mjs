import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const uid = { id: 42, username: 'gallery-fixture' }
const listed = []
const imported = []
const card = (id, name, extra = {}) => ({
  id, name, species: 'Koala', role: 'Archivist', title: null, bio: 'Keeps the moon archive.',
  icon: '🐨', imagePath: null, isPublic: false, isMature: false, botId: null, ...extra,
})
const upstream = createServer(async (req, res) => {
  res.setHeader('content-type', 'application/json')
  const url = new URL(req.url, 'http://fixture')
  const answer = (data) => res.end(JSON.stringify({ success: true, data }))
  if (url.pathname === '/api/auth/first-party/password') {
    return res.end(JSON.stringify({ success: true, user: uid, delegationToken: 'fixture-only' }))
  }
  if (req.headers.authorization !== 'Bearer fixture-only') {
    res.statusCode = 401
    return res.end('{}')
  }
  if (url.pathname === '/api/creative-profiles/catalog') {
    const cursor = url.searchParams.get('cursor')
    const q = url.searchParams.get('q')
    listed.push({ cursor, q })
    if (q) return answer({ items: [card(3, 'Archive match')], nextCursor: null })
    if (cursor) return answer({ items: [card(2, 'Second page', { isPublic: true, imagePath: '/api/art/images/22533/file' })], nextCursor: null })
    return answer({ items: [card(3, 'First page', { isPublic: true, imagePath: 'https://unapproved.example/images/person.webp' })], nextCursor: '3' })
  }
  if (url.pathname === '/api/creative-profiles' && req.method === 'POST') {
    const body = JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString())
    imported.push(body)
    return answer({ joined: [{ id: 77, characterId: 3, name: 'First page' }], skipped: [{ name: 'Second page', reason: 'Already joined elsewhere.' }] })
  }
  res.statusCode = 404
  res.end('{}')
})

upstream.listen(0, '127.0.0.1')
await once(upstream, 'listening')
const stub = createServer().listen(0, '127.0.0.1')
await once(stub, 'listening')
const port = stub.address().port
await new Promise(resolve => stub.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
    NUXT_RAINBOW_SESSION_SECRET: randomBytes(48).toString('hex'), NUXT_PUBLIC_SITE_URL: base,
    NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + upstream.address().port },
})
let browser
try {
  for (let i = 0; ; i++) {
    const response = await fetch(base + '/api/health').catch(() => null)
    if (response?.ok) break
    assert.ok(i < 100, 'Fixture server became healthy')
    await wait(150)
  }
  assert.equal((await fetch(base + '/api/character-library')).status, 401)
  assert.equal((await fetch(base + '/api/character-library', { method: 'POST', headers: { origin: 'https://wrong.example' } })).status, 403)
  assert.equal(listed.length, 0)
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    await page.route('https://kindrobots.org/api/art/images/22533/file', route =>
      route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jpZsAAAAASUVORK5CYII=', 'base64') }),
    )
    await page.goto(base + '/login?returnTo=%2Fcharacters%2Fnew')
    await page.getByRole('textbox', { name: 'Username' }).fill(uid.username)
    await page.getByLabel('Password').fill('fixture-only')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('link', { name: /From Kind Robots/ }).click()
    await page.getByRole('heading', { name: 'Your Kind Robots characters' }).waitFor()
    await page.getByRole('heading', { name: 'First page' }).waitFor()
    await page.getByRole('heading', { name: 'Second page' }).waitFor()
    assert.equal(new URL(page.url()).origin, base)
    assert.equal(await page.locator('img[src*="unapproved.example"]').count(), 0)
    const portrait = page.locator('img[src="https://kindrobots.org/api/art/images/22533/file"]')
    await portrait.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('img[src="https://kindrobots.org/api/art/images/22533/file"]')?.naturalWidth > 0)
    await page.getByRole('checkbox', { name: 'Select First page' }).check()
    await page.getByRole('checkbox', { name: 'Select Second page' }).check()
    await page.getByText('Public characters stay public; private ones stay private.', { exact: false }).waitFor()
    assert.equal(imported.length, width === 390 ? 0 : 1, 'selection does not import')
    await page.getByRole('button', { name: 'Bring selected to Rainbow' }).click()
    await page.getByText('1 now on Rainbow.').waitFor()
    await page.getByText('Second page: Already joined elsewhere.').waitFor()
    assert.deepEqual(imported.at(-1), { partners: [{ partnerKind: 'CHARACTER', partnerId: 3 }, { partnerKind: 'CHARACTER', partnerId: 2 }] })
    await page.getByRole('searchbox').fill('archive')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await page.getByRole('heading', { name: 'Archive match' }).waitFor()
    assert.equal(await page.getByRole('heading', { name: 'First page' }).count(), 0)
    assert.equal(listed.at(-1).q, 'archive')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
    await context.close()
  }
  console.log('Rainbow character library: authenticated browsing, infinite pagination, search, safe portraits and explicit bulk import passed at 390px and 1440px.')
} finally {
  await browser?.close()
  app.kill()
  upstream.close()
}
