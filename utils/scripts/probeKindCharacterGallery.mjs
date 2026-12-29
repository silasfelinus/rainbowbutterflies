import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const uid = { id: 42, username: 'gallery-fixture' }
const other = { id: 43, username: 'other-fixture' }
const portraitPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jpZsAAAAASUVORK5CYII=', 'base64')
let portraitRequests = 0
let redirectedRequests = 0
let deniedTenantRequests = 0
const listed = []
const imported = []
const card = (id, name, extra = {}) => ({
  id, name, species: 'Koala', role: 'Archivist', title: null, bio: 'Keeps the moon archive.',
  icon: '🐨', imagePath: null, isPublic: false, isMature: false, botId: null, ...extra,
})
const dossiers = { 3: { honorific: 'the Moon Keeper', class: 'Night archivist', personality: 'Patient, nosy', sampleResponse: 'Shh. The moon is reading.' }, 2: {} }
const dossier = (id, name, extra, about) => ({
  card: { ...card(id, name, extra), userId: 42, artPrompt: 'never sent to a browser' },
  honorific: 'adventurer', class: null, alignment: null, gender: null, designer: null, presentation: null,
  backstory: 'Keeps the moon archive.', personality: null, drive: 'A second moon', quirks: null, voice: null,
  sampleResponse: null, achievements: null, artPrompt: 'never sent to a browser',
  stats: { charm: 'RARE', empathy: 'COMMON', grace: 'COMMON', luck: 'COMMON', might: 'COMMON', wits: 'EPIC' },
  mind: { education: 'Night school.', philosophers: 'Hypatia, Laozi', philosophies: 'Patience: the moon comes back' },
  crafts: ['TEXT', 'ART', 'DIRECTOR'].map((kind) => ({ kind, inspirations: kind + ' influence', style: kind + ' style', statement: '', jobs: 0, isSuggested: true })),
  needsApproval: false, ...about,
})
const upstream = createServer(async (req, res) => {
  res.setHeader('content-type', 'application/json')
  const url = new URL(req.url, 'http://fixture')
  const answer = (data) => res.end(JSON.stringify({ success: true, data }))
  if (url.pathname === '/api/auth/first-party/password') {
    const body = JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString())
    const person = body.username === other.username ? other : uid
    return res.end(JSON.stringify({ success: true, user: person, delegationToken: person === other ? 'fixture-other' : 'fixture-only' }))
  }
  if (url.pathname === '/redirect-target') {
    redirectedRequests++
    return res.end('should never be fetched')
  }
  if (/^\/api\/creative-profiles\/catalog\/[0-9]+\/portrait$/.test(url.pathname)) {
    portraitRequests++
    assert.equal(req.method, 'GET')
    assert.equal(url.search, '')
    if (req.headers.authorization !== 'Bearer fixture-only') {
      if (req.headers.authorization === 'Bearer fixture-other') deniedTenantRequests++
      res.statusCode = 403
      return res.end('{}')
    }
    const id = +url.pathname.split('/')[4]
    if (id === 4) {
      res.statusCode = 404
      return res.end('{}')
    }
    if (id === 90) {
      res.writeHead(302, { location: '/redirect-target' })
      return res.end()
    }
    if (id === 91) {
      res.setHeader('content-type', 'image/svg+xml')
      return res.end('<svg xmlns="http://www.w3.org/2000/svg"/>')
    }
    if (id === 92) {
      res.setHeader('content-type', 'image/png')
      return res.end('<html>Not an image</html>')
    }
    if (id === 93) {
      res.setHeader('content-type', 'image/png')
      res.setHeader('content-length', 12 * 1024 * 1024 + 1)
      return res.end()
    }
    res.setHeader('content-type', 'image/png')
    return res.end(portraitPng)
  }
  if (url.pathname === '/api/creative-profiles/catalog' && req.headers.authorization === 'Bearer fixture-other') {
    return answer({ items: [card(43, 'Second account only')], nextCursor: null })
  }
  if (req.headers.authorization !== 'Bearer fixture-only') {
    res.statusCode = 401
    return res.end('{}')
  }
  if (url.pathname === '/api/creative-profiles/catalog') {
    const cursor = url.searchParams.get('cursor')
    const q = url.searchParams.get('q')
    listed.push({ cursor, q })
    if (q) return answer({ items: [card(4, 'Archive match', { hasOwnedPortrait: true, imagePath: '/images/characters/demo.webp' })], nextCursor: null })
    if (cursor) return answer({ items: [card(2, 'Second page', { isPublic: true, imagePath: '/api/art/images/22533/file' })], nextCursor: null })
    return answer({ items: [card(3, 'First page', { hasOwnedPortrait: true, imagePath: 'https://unapproved.example/images/person.webp' })], nextCursor: '3' })
  }
  if (url.pathname === '/api/creative-profiles/catalog/3') return answer(dossier(3, 'First page', { hasOwnedPortrait: true }, dossiers[3]))
  if (url.pathname === '/api/creative-profiles/catalog/2') return answer(dossier(2, 'Second page', { isPublic: true }, dossiers[2]))
  if (url.pathname === '/api/creative-profiles' && req.method === 'POST') {
    const body = JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString())
    imported.push(body)
    if (body.partners.length === 1) return answer({ joined: [{ id: 78, characterId: 2, name: 'Second page' }], skipped: [] })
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
  assert.equal((await fetch(base + '/api/character-library/3/portrait')).status, 401)
  assert.equal((await fetch(base + '/api/character-library/3')).status, 401)
  assert.equal(portraitRequests, 0, 'a signed-out request never reaches Kind Robots')
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  const anotherContext = await browser.newContext()
  const anotherPage = await anotherContext.newPage()
  await anotherPage.goto(base + '/login')
  const authenticatedDenial = await anotherPage.evaluate(async (username) => {
    const login = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, password: 'fixture-only' }),
    })
    const me = await fetch('/api/auth/me').then(response => response.json())
    const portrait = await fetch('/api/character-library/3/portrait')
    return { login: login.status, authenticated: me.authenticated, userId: me.user?.id, portrait: portrait.status }
  }, other.username)
  assert.deepEqual(authenticatedDenial, { login: 200, authenticated: true, userId: other.id, portrait: 404 })
  assert.equal(portraitRequests, 1, 'a different tenant reaches the owner check')
  assert.equal(deniedTenantRequests, 1, 'Kind Robots received and denied the second tenant delegation')
  await anotherContext.close()
  for (const width of [390, 820, 1440]) {
    const beforeImport = imported.length
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    await page.route('https://kindrobots.org/api/art/images/22533/file', route =>
      route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jpZsAAAAASUVORK5CYII=', 'base64') }),
    )
    await page.route('https://kindrobots.org/images/characters/demo.webp', route =>
      route.fulfill({ contentType: 'image/png', body: portraitPng }),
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
    const safePage = await page.evaluate(() => fetch('/api/character-library').then(response => response.json()))
    assert.equal(safePage.items[0].imagePath, null, 'unsafe raw URLs are stripped before reaching the browser')
    const privatePortrait = page.locator('img[src="/api/character-library/3/portrait"]')
    await privatePortrait.scrollIntoViewIfNeeded()
    await privatePortrait.evaluate((img) => img.decode())
    assert.ok(await privatePortrait.evaluate((img) => img.naturalWidth > 0))
    const ownerImage = await page.evaluate(async () => {
      const image = await fetch('/api/character-library/3/portrait?url=https://unapproved.example/')
      return { status: image.status, headers: Object.fromEntries(image.headers), bytes: Array.from(new Uint8Array(await image.arrayBuffer())) }
    })
    assert.equal(ownerImage.status, 200)
    assert.equal(ownerImage.headers['cache-control'], 'private, no-store')
    assert.equal(ownerImage.headers['cross-origin-resource-policy'], 'same-origin')
    assert.equal(ownerImage.headers['x-content-type-options'], 'nosniff')
    assert.deepEqual(Buffer.from(ownerImage.bytes), portraitPng)
    const beforeInvalid = portraitRequests
    assert.equal(await page.evaluate(() => fetch('/api/character-library/2147483648/portrait').then(response => response.status)), 404)
    assert.equal(portraitRequests, beforeInvalid)
    for (const id of [90, 91, 92, 93]) {
      assert.equal(await page.evaluate((id) => fetch('/api/character-library/' + id + '/portrait').then(response => response.status), id), 502)
    }
    assert.equal(redirectedRequests, 0)
    const portrait = page.locator('img[src="https://kindrobots.org/api/art/images/22533/file"]')
    await portrait.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('img[src="https://kindrobots.org/api/art/images/22533/file"]')?.naturalWidth > 0)
    await page.getByRole('checkbox', { name: 'Select First page' }).check()
    // A card opens the dossier at its own address; the tick stays behind it.
    await page.getByRole('link', { name: 'Second page' }).evaluate((link) => {
      document.addEventListener('click', () => { window.placeAtClick = link.getBoundingClientRect().top }, { capture: true, once: true })
    })
    await page.getByRole('link', { name: 'First page' }).click()
    await page.getByRole('heading', { name: 'Add First page to Rainbow?' }).waitFor()
    await page.getByRole('heading', { name: 'First page', level: 1 }).waitFor()
    assert.equal(new URL(page.url()).searchParams.get('character'), '3')
    await page.getByText('Shh. The moon is reading.').waitFor()
    await page.getByText('the Moon Keeper').waitFor()
    assert.equal(await page.getByRole('link', { name: /on Kind Robots/ }).getAttribute('href'), 'https://kindrobots.org/characters?character=3')
    await page.getByRole('tab', { name: /Beliefs/ }).click()
    await page.getByText('the moon comes back').waitFor()
    await page.getByRole('tab', { name: /Crafts/ }).click()
    await page.getByText('TEXT style').waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
    // Coming back from the Kind Robots tab checks the sign-in and changes nothing.
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await page.waitForTimeout(300)
    await page.getByText('TEXT style').waitFor()
    await page.goBack()
    await page.getByRole('checkbox', { name: 'Select First page' }).waitFor()
    assert.ok(await page.getByRole('checkbox', { name: 'Select First page' }).isChecked(), 'ticks are kept')
    const moved = await page.getByRole('link', { name: 'Second page' }).evaluate((link) => link.getBoundingClientRect().top - window.placeAtClick)
    assert.ok(Math.abs(moved) < 3, `the gallery keeps its place, moved ${moved}px at ${width}px`)
    const raw = await page.evaluate(() => fetch('/api/character-library/3').then((response) => response.text()))
    assert.ok(!raw.includes('never sent'), 'only what the dossier shows leaves the server')
    assert.equal(await page.evaluate(() => fetch('/api/character-library/2147483648').then((response) => response.status)), 404)
    await page.getByRole('checkbox', { name: 'Select Second page' }).check()
    await page.getByText('Public characters stay public; private ones stay private.', { exact: false }).waitFor()
    assert.equal(imported.length, beforeImport, 'selection does not import')
    await page.getByRole('button', { name: 'Bring selected to Rainbow' }).click()
    await page.getByText('1 now on Rainbow.').waitFor()
    await page.getByText('Second page: Already joined elsewhere.').waitFor()
    assert.deepEqual(imported.at(-1), { partners: [{ partnerKind: 'CHARACTER', partnerId: 3 }, { partnerKind: 'CHARACTER', partnerId: 2 }] })
    // Adding one from its dossier, opened by its address.
    await page.goto(base + '/characters/new?start=kind-robots&character=2')
    await page.getByRole('button', { name: 'Yes, add Second page' }).click()
    await page.getByRole('heading', { name: 'Second page is on Rainbow now!' }).waitFor()
    assert.deepEqual(imported.at(-1), { partners: [{ partnerKind: 'CHARACTER', partnerId: 2 }] })
    assert.equal(await page.getByRole('link', { name: /Give them a job/ }).getAttribute('href'), '/characters/78?tab=edit')
    await page.getByRole('link', { name: 'Meet more characters' }).click()
    await page.getByRole('searchbox').fill('archive')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await page.getByRole('heading', { name: 'Archive match' }).waitFor()
    const fallback = page.locator('img[src="https://kindrobots.org/images/characters/demo.webp"]')
    await fallback.scrollIntoViewIfNeeded()
    await fallback.evaluate((img) => img.decode())
    assert.equal(await page.getByRole('heading', { name: 'First page' }).count(), 0)
    assert.equal(listed.at(-1).q, 'archive')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
    if (width === 820) {
      await page.getByRole('button', { name: 'Clear', exact: true }).click()
      await privatePortrait.scrollIntoViewIfNeeded()
      await privatePortrait.evaluate((img) => img.decode())
      await page.evaluate(() => { document.body.dataset.sameDocumentFixture = 'yes' })
      const swapped = await page.evaluate(async (username) => {
        const response = await fetch('/api/auth/login', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ username, password: 'fixture-only' }),
        })
        return response.status
      }, other.username)
      assert.equal(swapped, 200)
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await page.getByRole('heading', { name: 'Second account only' }).waitFor()
      assert.equal(await page.getByRole('heading', { name: 'Archive match' }).count(), 0)
      assert.equal(await page.locator('img[src*="demo.webp"], img[src="/api/character-library/3/portrait"]').count(), 0)
      const logout = await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }).then(response => response.status))
      assert.equal(logout, 200)
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await page.getByRole('link', { name: 'Sign in to make a character' }).waitFor()
      assert.equal(await page.getByRole('heading', { name: 'Second account only' }).count(), 0)
      assert.equal(await page.locator('body').getAttribute('data-same-document-fixture'), 'yes')
    }
    await context.close()
  }
  console.log('Rainbow character library: authenticated browsing, infinite pagination, search, private portrait bytes and tenant/redirect/type boundaries, public fallback, dossiers and explicit bulk import passed at 390px, 820px and 1440px.')
} finally {
  await browser?.close()
  app.kill()
  upstream.close()
}
