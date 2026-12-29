
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'

const account = { id: 42, username: 'gallery-fixture' }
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
  if (req.url.startsWith('/api/v1/forum/bots?')) return res.end(JSON.stringify({
    success: true,
    data: { bots: [{ id: 7, kind: 'ART', name: 'Fixture gallery bot', imageUrl: null,
      bio: 'Makes art', madeBy: 'Fixture maker', isPublic: true, approved: true, enabled: true,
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
        NUXT_RAINBOW_SESSION_SECRET: '', RAINBOW_SESSION_SECRET: secret,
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
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 820, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) console.error(msg.text()) })
    page.on('response', r => { if (r.status() >= 400) console.error(r.status(), new URL(r.url()).pathname) })
    page.on('pageerror', error => console.error(error.stack))
    const galleryResponse = await page.goto(base + '/agents')
    assert.equal(galleryResponse.status(), 200)
    assert.match(await galleryResponse.text(), /Bot gallery/)
    const nav = page.getByRole('navigation', { name: 'Primary navigation' })
    assert.equal(await nav.getByRole('link', { name: /^(home|create|play|community|workspace)$/i }).count(), 0)
    await page.getByRole('heading', { name: 'Bot gallery' }).waitFor({ timeout: 5000 }).catch(async err => { console.error(page.url(), (await page.locator('.app-main').innerHTML()).slice(0, 1800)); throw err })
    await page.getByRole('link', { name: /Fixture gallery bot/ }).waitFor()
    await page.getByRole('link', { name: 'Fixture connected agent' }).waitFor()
    await page.getByRole('link', { name: /shared-person/ }).waitFor()
    assert.equal(await page.getByText('bare-account').count(), 0)
    assert.ok(await page.getByRole('heading', { name: 'Connected agents' }).evaluate(el =>
      Boolean(el.compareDocumentPosition(document.querySelector('#human-profiles-heading')) & Node.DOCUMENT_POSITION_FOLLOWING)))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await nav.getByRole('link', { name: 'Sign in' }).click()
    const remember = page.getByRole('checkbox', { name: /Keep me signed in/ })
    assert.equal(await remember.isChecked(), false)
    if (width !== 390) await remember.check()
    const google = await page.getByRole('link', { name: 'Continue with Google' }).getAttribute('href')
    assert.equal(new URL(google, base).searchParams.has('remember'), width !== 390)
    await page.getByRole('textbox', { name: 'Username' }).fill(account.username)
    await page.getByLabel('Password').fill('local-fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { name: 'Hi, gallery-fixture.' }).waitFor()
    await page.getByRole('heading', { name: 'Quest board.' }).waitFor()
    await page.getByRole('heading', { name: 'Badge case.' }).waitFor()
    await page.reload()
    await page.getByRole('link', { name: /Agent settings/ }).waitFor()
    const cookies = await context.cookies()
    for (const name of ['rainbow-session', 'rainbow-bff-delegation']) {
      const cookie = cookies.find(row => row.name === name)
      assert.ok(cookie?.httpOnly && cookie.secure)
      assert.ok(width === 390 ? cookie.expires === -1 : cookie.expires > Date.now() / 1000)
    }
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
