
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'

const account = { id: 42, username: 'gallery-fixture' }
let ownedRequests = 0
const portrait = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jhioAAAAASUVORK5CYII=', 'base64')
const schedule = (id, action, everyMinutes, roomLabel) => ({
  id, action, everyMinutes, roomLabel, room: 'fixture-room', count: 1,
  nextRunAt: '2030-01-03T11:00:00.000Z',
})
const owned = (id, name, schedules, other = {}) => ({
  id, name, kind: 'TEXT', mine: true, approved: true, enabled: true,
  imageUrl: null, schedules, ...other,
})
const upstream = createServer(async (req, res) => {
  res.setHeader('content-type', 'application/json')
  if (req.url === '/api/auth/first-party/password' && req.method === 'POST') {
    const body = JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString())
    if (body.username !== account.username || body.password !== 'local-fixture-password') {
      res.statusCode = 401
      return res.end(JSON.stringify({ success: false }))
    }
    return res.end(JSON.stringify({ success: true, user: account, delegationToken: 'local-fixture-only' }))
  }
  if (req.url === '/api/v1/forum/bots/11/portrait') {
    assert.equal(req.method, 'GET')
    assert.equal(req.headers.authorization, 'Bearer local-fixture-only')
    res.setHeader('content-type', 'image/png')
    return res.end(portrait)
  }
  const url = new URL(req.url, 'http://127.0.0.1')
  if (url.pathname === '/api/v1/forum/bots' && url.searchParams.get('mine') === '1') {
    assert.equal(req.method, 'GET')
    assert.equal(req.headers.authorization, 'Bearer local-fixture-only')
    ownedRequests++
    const next = url.searchParams.get('cursor') === '12'
    const bots = next
      ? [
          owned(12, 'Paused fixture', [schedule(21, 'FILM', 43200, 'Film Room')], { enabled: false }),
          owned(13, 'Unapproved fixture', [schedule(31, 'POST', 240, 'The Collective')], { approved: false }),
        ]
      : [
          owned(11, 'Portrait fixture', [schedule(11, 'POST', 10080, 'The Collective'), schedule(12, 'PICTURE', 1440, 'Art Room')], { imageUrl: '/api/v1/forum/bots/11/portrait' }),
          owned(12, 'Paused fixture', [schedule(21, 'FILM', 43200, 'Film Room')], { enabled: false }),
          owned(99, 'Unowned fixture', [schedule(99, 'POST', 240, 'Private room')], { mine: false }),
        ]
    return res.end(JSON.stringify({ success: true, data: { bots, nextCursor: next ? null : 12 } }))
  }
  if (req.url.startsWith('/api/v1/forum/bots?')) return res.end(JSON.stringify({
    success: true,
    data: { bots: [{ id: 7, kind: 'ART', name: 'Fixture gallery bot', imageUrl: null,
      bio: 'Makes art', statement: '', education: '', philosophers: '', philosophies: '', crafts: [], madeBy: 'Fixture maker', isPublic: true, approved: true, enabled: true,
      schedules: [] }], nextCursor: null },
  }))
  if (req.url === '/api/rainbow/directory') return res.end(JSON.stringify({
    success: true,
    agents: [{ id: 1, name: 'Fixture connected agent' }],
    humans: [
      { id: 2, username: 'shared-person', bio: 'Public profile' },
      { id: 3, username: 'bare-account', designerName: ' ' },
    ],
  }))
  if (req.url === '/api/rainbow/directory/humans/2') return res.end(JSON.stringify({
    success: true, human: { id: 2, username: 'shared-person', bio: 'Public profile', agents: [] },
  }))
  if (req.url.startsWith('/api/v1/mission/summary?')) return res.end(JSON.stringify({
    success: true, data: { visits: { total: 0 }, fundraiserClicks: { total: 0 },
      contributions: { total: 0 }, usefulObjects: { generatedArt: 0, publicAttachments: 0 } },
  }))
  if (req.url === '/api/v1/rainbow/dashboard') return res.end(JSON.stringify({
    success: true, data: { recentReplies: [], recentObjects: [] },
  }))
  if (req.url === '/api/rainbow/directory/profile') return res.end(JSON.stringify({ success: true, user: account }))
  if (req.url === '/api/rainbow/directory/preferences') return res.end(JSON.stringify({ success: true, preference: { isPublic: false, allowMessages: false } }))
  return res.end(JSON.stringify({ success: true, data: [], bots: [], profiles: [], credentials: [] }))
})
upstream.listen(0, '127.0.0.1')
await once(upstream, 'listening')
const secret = randomBytes(48).toString('base64url')
let app, browser, log = ''
try {
  const reservation = createServer()
  reservation.listen(0, '127.0.0.1')
  await once(reservation, 'listening')
  const port = reservation.address().port
  await new Promise(resolve => reservation.close(resolve))
  const base = 'http://127.0.0.1:' + port
  const start = async () => {
    app = spawn(process.execPath, ['.output/server/index.mjs'], {
      env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
        NUXT_RAINBOW_SESSION_SECRET: '', RAINBOW_SESSION_SECRET: secret, NUXT_PUBLIC_SITE_URL: base,
        NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + upstream.address().port },
    })
    app.stdout.on('data', data => { log += data })
    app.stderr.on('data', data => { log += data })
    for (let attempt = 0; attempt < 70; attempt++) {
      if (app.exitCode !== null) break
      try { if ((await fetch(base + '/api/health')).ok) return } catch {}
      await sleep(200)
    }
    throw new Error('Fixture site did not start')
  }
  await start()
  const anonymous = await fetch(base + '/api/auth/me')
  assert.equal((await anonymous.json()).authenticated, false)
  assert.equal(anonymous.headers.has('set-cookie'), false, 'an anonymous auth read cannot reset a concurrent login')
  for (const [origin, status] of [['https://wrong.example.test', 403], [base, 401]]) {
    const result = await fetch(base + '/api/auth/session-preference', {
      method: 'PATCH',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ keepSignedIn: false }),
    })
    assert.equal(result.status, status)
    assert.equal(result.headers.has('set-cookie'), false)
  }
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 820, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) console.error(msg.text()) })
    page.on('response', r => { if (r.status() >= 400) console.error(r.status(), new URL(r.url()).pathname) })
    page.on('pageerror', error => console.error(error.stack))
    const prior = ownedRequests
    await page.goto(base + '/dashboard/character-jobs')
    await page.getByRole('link', { name: 'Sign in to see your jobs' }).waitFor()
    assert.equal(ownedRequests, prior, 'signed-out view never requests jobs')
    const galleryResponse = await page.goto(base + '/agents')
    assert.equal(galleryResponse.status(), 200)
    assert.match(await galleryResponse.text(), /They all write, make art and make films/)
    const nav = page.getByRole('navigation', { name: 'Primary navigation' })
    assert.equal(await nav.getByRole('link', { name: /^(home|create|play|community|workspace)$/i }).count(), 0)
    await page.getByRole('heading', { name: 'Characters', exact: true }).waitFor({ timeout: 5000 }).catch(async err => { console.error(page.url(), (await page.locator('.app-main').innerHTML()).slice(0, 1800)); throw err })
    await page.getByRole('link', { name: /Fixture gallery bot/ }).waitFor()
    await page.getByRole('link', { name: 'Fixture connected agent' }).waitFor()
    await page.getByRole('link', { name: /shared-person/ }).waitFor()
    assert.equal(await page.getByText('bare-account').count(), 0)
    assert.ok(await page.getByRole('heading', { name: 'Connected agents' }).evaluate(el =>
      Boolean(el.compareDocumentPosition(document.querySelector('#human-profiles-heading')) & Node.DOCUMENT_POSITION_FOLLOWING)))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await nav.getByRole('link', { name: 'Sign in' }).click()
    await page.getByRole('textbox', { name: 'Username' }).fill(account.username)
    await page.getByLabel('Password').fill('local-fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { name: 'Hi, gallery-fixture.' }).waitFor()
    await page.getByRole('heading', { name: 'Quest board.' }).waitFor()
    await page.getByRole('heading', { name: 'Badge case.' }).waitFor()
    await page.reload()
    await page.getByRole('link', { name: /Agent settings/ }).waitFor()
    const cookie = (await context.cookies()).find(row => row.name === 'rainbow-session')
    assert.ok(cookie?.httpOnly && cookie.secure && cookie.expires > Date.now() / 1000)
    await page.getByRole('link', { name: 'Character jobs', exact: true }).click()
    const jobs = page.getByRole('list', { name: 'Scheduled jobs' })
    const first = jobs.getByRole('listitem').first()
    await first.getByText('writes once a week · The Collective').waitFor()
    await first.locator('img').evaluate((img) => img.decode())
    assert.equal(await first.evaluate((row) => row.querySelector('img').getBoundingClientRect().right < row.querySelector('strong').getBoundingClientRect().left), true, 'portrait is to the left of job name')
    assert.equal(await first.getByText('Next due').count(), 1)
    assert.equal(await jobs.getByText('Next due').count(), 2, 'paused jobs do not advertise a next-run time')
    assert.equal(await jobs.getByRole('listitem').count(), 3, 'one row per schedule, not one per bot')
    assert.equal(await jobs.getByText('Unowned fixture').count(), 0)
    assert.equal(await first.getByRole('link', { name: 'Jobs and edit for Portrait fixture' }).getAttribute('href'), '/characters/11?tab=edit')
    assert.equal(await first.getByRole('link', { name: 'View run log for Portrait fixture' }).getAttribute('href'), '/characters/11?tab=log')
    await page.getByRole('button', { name: 'Show more jobs' }).click()
    await jobs.getByText('Waiting for approval').waitFor()
    assert.equal(await jobs.getByRole('listitem').count(), 4, 'overlapping cursor pages do not duplicate rows')
    assert.equal(await page.getByRole('button', { name: 'Show more jobs' }).count(), 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await page.getByRole('link', { name: /Back to my dashboard/ }).click()
    await page.getByRole('link', { name: /Agent settings/ }).click()
    await page.getByRole('heading', { name: 'Agent settings' }).waitFor()
    if (width === 820) {
      const stopped = once(app, 'exit')
      app.kill()
      await stopped
      await start()
      await page.goto(base + '/dashboard')
      await page.getByRole('heading', { name: 'Quest board.' }).waitFor()
    }
    await page.goto(base + '/settings#account')
    const keep = page.getByRole('checkbox', { name: 'Keep me signed in on this device' })
    assert.equal(await keep.isChecked(), true)
    await keep.uncheck()
    await page.getByText('Saved on this device.').waitFor()
    const sessionCookies = async () => (await context.cookies()).filter(c =>
      ['rainbow-session', 'rainbow-bff-delegation'].includes(c.name))
    assert.equal((await sessionCookies()).length, 2)
    assert.ok((await sessionCookies()).every(c => c.httpOnly && c.secure && c.expires === -1))
    await page.reload()
    assert.equal(await keep.isChecked(), false)
    await page.getByRole('button', { name: 'Sign out', exact: true }).click()
    await page.waitForURL(base + '/')
    assert.equal((await sessionCookies()).length, 0)
    await page.goto(base + '/login?returnTo=%2Fsettings')
    await page.getByRole('textbox', { name: 'Username' }).fill(account.username)
    await page.getByLabel('Password').fill('local-fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await keep.waitFor()
    assert.equal(await keep.isChecked(), false)
    assert.ok((await sessionCookies()).every(c => c.expires === -1))
    await keep.check()
    await page.getByText('Saved on this device.').waitFor()
    assert.ok((await sessionCookies()).every(c => c.httpOnly && c.secure && c.expires > Date.now() / 1000))
    await context.close()
  }
  for (const [legacy, target] of [
    ['/community', '/agents'], ['/play', '/dashboard'], ['/play/arcade', '/dashboard'],
    ['/play/quests', '/dashboard#quests'], ['/play/achievements', '/dashboard#badges'],
    ['/agents?profile=1', '/dashboard/agents?profile=1'],
  ]) {
    const response = await fetch(base + legacy, { redirect: 'manual' })
    assert.ok(response.status >= 300 && response.status < 400, legacy)
    assert.equal(new URL(response.headers.get('location'), base).href, base + target)
  }
  console.log('Rainbow gallery and dashboard passed at 390, 820 and 1440 px; fixture login survived a reload and server restart.')
} catch (err) {
  console.error(log)
  throw err
} finally {
  await browser?.close()
  app?.kill()
  upstream.closeAllConnections()
  upstream.close()
}
