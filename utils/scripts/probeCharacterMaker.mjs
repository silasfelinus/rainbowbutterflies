import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'

const account = { id: 42, username: 'character-fixture' }
const saves = []
const generated = (label) => ({
  names: { first: ['Rain', 'River'], last: ['Vale', 'Stone'] },
  lives: ['Keeps a lighthouse on a tiny moon.'],
  statements: [label + ' statement'],
  inspirations: ['Ada, Eliot', 'Nina, Alice', 'Björk, Hokusai', 'Rumi, Goya'],
  roles: ['Asks one good question.'],
  minds: [{ education: 'Learned to read in a lighthouse.', philosophers: 'Lao Tzu', philosophies: 'Wonder: stay curious' }],
  music: ['A slow cello and soft bells'],
  looks: [{ style: label + ' style', loras: [], checkpoints: [] }],
})
const options = {
  kinds: { TEXT: { actions: ['POST'] }, ART: { actions: ['PICTURE'] }, DIRECTOR: { actions: ['FILM'] } },
  actions: { POST: { label: 'Post', maxCount: 1 }, PICTURE: { label: 'Picture', maxCount: 1 }, FILM: { label: 'Film', maxCount: 1 } },
  intervals: [240, 480, 720], limits: { loras: 5, checkpoints: 5, pictures: 12 },
  rooms: [{ slug: 'fixture', label: 'Fixture', isPrivate: false, isMature: false, actions: ['POST', 'PICTURE', 'FILM'] }],
  filmShots: [3, 4, 5], isAdmin: false, canMature: false,
  mix: { TEXT: generated('Writing'), ART: generated('Art'), DIRECTOR: generated('Film') },
  checkpoints: [], loras: [], videoLoras: [],
}
const upstream = createServer(async (req, res) => {
  const json = (value) => {
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(value))
  }
  if (req.url === '/api/auth/first-party/password') {
    assert.deepEqual(JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString()), {
      client_id: 'rainbow-butterflies', username: account.username, password: 'local-fixture-password',
    })
    return json({ success: true, user: account, delegationToken: 'local-fixture-only' })
  }
  if (req.url === '/api/v1/forum/bots/options') return json({ success: true, data: options })
  if (req.url === '/api/v1/forum/bots' && req.method === 'POST') {
    assert.equal(req.headers.authorization, 'Bearer local-fixture-only')
    const value = JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString())
    saves.push(value)
    return json({ success: true, data: { bot: { id: 7, ...value } } })
  }
  return json({ success: true, data: {}, avatars: [] })
})
upstream.listen(0, '127.0.0.1')
await once(upstream, 'listening')
let app, browser, logs = ''
try {
  const reservation = createServer()
  reservation.listen(0, '127.0.0.1')
  await once(reservation, 'listening')
  const port = reservation.address().port
  await new Promise((resolve) => reservation.close(resolve))
  const base = 'http://127.0.0.1:' + port
  app = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: String(port), HOST: '127.0.0.1',
      NUXT_RAINBOW_SESSION_SECRET: randomBytes(48).toString('base64url'), NUXT_PUBLIC_SITE_URL: base,
      NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + upstream.address().port },
  })
  app.stdout.on('data', (data) => { logs += data })
  app.stderr.on('data', (data) => { logs += data })
  let ready = false
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if ((await fetch(base + '/api/health')).ok) { ready = true; break } } catch {}
    if (app.exitCode !== null) break
    await sleep(250)
  }
  assert.ok(ready, 'Fixture site started')
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 820, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const login = await context.request.post(base + '/api/auth/login', { data: { username: account.username, password: 'local-fixture-password' } })
    assert.ok(login.ok())
    const page = await context.newPage()
    await page.goto(base + '/characters/new')
    await page.getByRole('link', { name: /Random mix/ }).click()
    for (const group of ['One character', 'Writing', 'Art', 'Films']) {
      await page.getByRole('heading', { name: group, exact: true }).waitFor()
    }
    assert.equal(await page.getByRole('button', { name: /^(Writer|Artist|Director)$/ }).count(), 0)
    const kept = page.getByRole('button', { name: 'Keep this name' })
    await kept.click()
    const nameBefore = await page.locator('.mx-name').textContent()
    await page.getByRole('button', { name: /Roll again/ }).click()
    assert.equal(await page.locator('.mx-name').textContent(), nameBefore)
    await page.getByRole('button', { name: /Use this one/ }).click()
    await page.getByRole('tab', { name: /Art/ }).click()
    assert.equal(await page.getByLabel('Art style').inputValue(), 'Art style')
    await page.getByRole('tab', { name: /Films/ }).click()
    assert.equal(await page.getByLabel('The look of their films').inputValue(), 'Film style')
    assert.equal(await page.getByLabel(/^Music/).inputValue(), 'A slow cello and soft bells')
    await page.getByRole('tab', { name: /Writing/ }).click()
    assert.equal(await page.getByLabel('How they write').inputValue(), 'Writing style')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.equal(await page.getByRole('button', { name: /Put .* to work/ }).count(), 0)
    await page.getByRole('button', { name: /Add a job/ }).click()
    await page.getByRole('button', { name: /Put .* to work/ }).waitFor()
    await page.getByRole('button', { name: 'Save without a job' }).click()
    await page.waitForURL('**/characters/7')
    const sent = saves.at(-1)
    assert.equal(sent.name, nameBefore)
    assert.equal(sent.style, 'Writing style')
    assert.equal(new Set([sent.inspirations, ...sent.crafts.map(({ inspirations }) => inspirations)]).size, 3)
    assert.deepEqual(sent.crafts.map(({ kind, style }) => [kind, style]), [
      ['ART', 'Art style'], ['DIRECTOR', 'Film style'],
    ])
    assert.equal(sent.film.music, 'A slow cello and soft bells')
    assert.deepEqual(sent.schedules, [])
    assert.equal(sent.enabled, false)
    await page.goto(base + '/characters/new')
    await page.getByRole('link', { name: /From scratch/ }).click()
    await page.getByRole('tab', { name: /Films/ }).waitFor()
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Blank fixture')
    await page.getByRole('textbox', { name: 'Bio', exact: true }).fill('This is a fresh character with one identity.')
    await page.getByRole('button', { name: 'Save character' }).click()
    await page.waitForURL('**/characters/7')
    const scratch = saves.at(-1)
    assert.equal(scratch.kind, 'TEXT')
    assert.match(scratch.style, /own voice/)
    assert.deepEqual(scratch.crafts.map(({ kind, style }) => [kind, style]), [
      ['ART', 'Use imagery that fits their character and the picture brief.'],
      ['DIRECTOR', 'Use shots that fit their character and the film brief.'],
    ])
    assert.deepEqual([scratch.inspirations, ...scratch.crafts.map(({ inspirations }) => inspirations)], ['', '', ''])
    assert.deepEqual(scratch.schedules, [])
    assert.equal(scratch.enabled, false)
    await context.close()
  }
  assert.equal(saves.length, 6)
  console.log('Verified random mix and scratch maker on phone, tablet and desktop; no schedule or enable on normal save.')
} catch (error) {
  console.error(logs)
  throw error
} finally {
  await browser?.close()
  app?.kill()
  upstream.close()
}