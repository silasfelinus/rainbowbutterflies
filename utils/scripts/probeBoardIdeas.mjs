import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'

const rows = new Map()
let seq = 0
let enabled = false
let writes = 0
const roles = { moderator: { id: 42, username: 'moderator' }, neighbor: { id: 43, username: 'neighbor' } }
const result = (res, data, status = 200) => {
  res.statusCode = status
  return res.end(JSON.stringify({ success: status < 400, data }))
}
const upstream = createServer(async (req, res) => {
  res.setHeader('content-type', 'application/json')
  const payload = ['POST', 'PUT', 'PATCH'].includes(req.method)
    ? JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString()) : null
  if (req.url === '/api/auth/first-party/password') {
    const user = roles[payload.username]
    if (!user || payload.password !== 'fixture-password') return result(res, null, 401)
    return res.end(JSON.stringify({ success: true, user, delegationToken: user.username }))
  }
  const actor = roles[req.headers.authorization?.replace(/^Bearer /, '')]
  const admin = actor?.username === 'moderator'
  const url = new URL(req.url, 'http://127.0.0.1')
  const match = /^\/api\/(v1|admin)\/forum\/community-ideas\/([^/]+)(?:\/(\d+)(?:\/vote)?)?$/.exec(url.pathname)
  if (match) {
    const [, lane, board, rawId] = match
    if (!enabled) return result(res, null, 404)
    if (req.method !== 'GET') writes++
    const list = rows.get(board) ?? []
    if (req.method === 'GET') return result(res, {
      ideas: list.filter(i => i.published).map(i => ({ ...i, viewerHasVoted: Boolean(actor && i.voter === actor.id) })),
      canModerate: admin,
      godModeAvailable: board === 'fifteen-seconds',
      ...(admin ? { pending: list.filter(i => !i.published) } : {}),
    })
    if (req.method === 'POST') {
      assert.deepEqual(Object.keys(payload).sort(), ['body', 'title'])
      const idea = {
        id: ++seq, ...payload, published: Boolean(actor), official: false,
        createdAt: new Date().toISOString(), weight: 0, viewerHasVoted: false,
        author: { kind: actor ? 'HUMAN' : 'GUEST', displayName: actor?.username ?? 'Guest' },
      }
      list.push(idea); rows.set(board, list)
      return result(res, { status: actor ? 'published' : 'pending' }, 201)
    }
    const item = list.find(i => i.id === Number(rawId))
    if (!item) return result(res, null, 404)
    if (req.method === 'PUT' && actor && item.published) {
      item.weight = Number(payload.voted); item.voter = payload.voted ? actor.id : null
      return result(res, { idea: item })
    }
    if (req.method === 'PATCH' && lane === 'admin' && admin) {
      if ('published' in payload) item.published = payload.published
      else if (item.published) item.official = payload.official
      else return result(res, null, 409)
      return result(res, { status: item.published ? 'published' : 'pending', idea: item })
    }
    return result(res, null, 403)
  }
  const film = { slug: 'fifteen-seconds', label: 'Five Seconds', description: 'Film pitches', isFilms: true }
  const collective = { slug: 'the-collective', label: 'The Collective', description: 'Picture ideas' }
  if (url.pathname === '/api/v1/forum/channels') return result(res, { channels: [film, collective] })
  if (url.pathname === '/api/v1/forum/rooms') return result(res, { rooms: [film, collective] })
  if (url.pathname.includes('/api/v1/forum/rooms/')) return result(res, {
    room: { ...(url.pathname.endsWith('fifteen-seconds') ? film : collective), isPrivate: false, isMature: false, dailyPictures: 0, picturesToday: 0 },
    threads: [], nextCursor: null,
  })
  return result(res, { threads: [], nextCursor: null })
})
upstream.listen(0, '127.0.0.1')
await once(upstream, 'listening')
let site, browser
try {
  const port = Number(process.env.PROBE_PORT) || 4328
  const base = 'http://127.0.0.1:' + port
  site = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
      NUXT_RAINBOW_SESSION_SECRET: '', RAINBOW_SESSION_SECRET: randomBytes(48).toString('base64url'),
      NUXT_PUBLIC_SITE_URL: base, NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + upstream.address().port },
  })
  let ready = false
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(base + '/api/health')).ok) { ready = true; break } } catch {}
    await sleep(250)
  }
  assert.ok(ready)
  assert.equal((await fetch(base + '/api/board-ideas/social')).status, 404)
  assert.equal((await fetch(base + '/api/board-ideas/the-collective', {
    method: 'POST', headers: { origin: 'https://example.test', 'content-type': 'application/json' }, body: '{}',
  })).status, 403)
  assert.equal((await fetch(base + '/api/board-ideas/the-collective/1', {
    method: 'PATCH', headers: { origin: base, 'content-type': 'application/json' }, body: '{"official":true}',
  })).status, 401)
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  const filmPath = '/forum?board=fifteen-seconds'
  async function login(page, name) {
    await page.goto(base + '/login')
    await page.getByRole('textbox', { name: 'Username' }).fill(name)
    await page.getByLabel('Password').fill('fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { name: 'Your dashboard' }).waitFor()
  }
  async function enter(page, path) {
    await page.goto(base + path, { waitUntil: 'networkidle' })
    const box = page.locator('.bo-ideas')
    await box.locator('summary').waitFor()
    await box.locator('summary').focus()
    await page.keyboard.press('Enter')
    await box.getByRole('button', { name: 'Submit idea' }).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    return box
  }
  const guest = await browser.newPage({ viewport: { width: 390, height: 850 }, hasTouch: true })
  for (const [route, board, heading] of [
    [filmPath, 'fifteen-seconds', 'Five Seconds'],
    ['/collective', 'the-collective', 'The Collective'],
  ]) {
    const denied = guest.waitForResponse(r => r.url().endsWith('/api/board-ideas/' + board))
    await guest.goto(base + route)
    await guest.getByRole('heading', { name: heading, exact: true }).waitFor()
    assert.equal((await denied).status(), 503)
    assert.equal(await guest.locator('.bo-ideas').count(), 0)
    assert.equal(await guest.getByRole('button', { name: 'Submit idea' }).count(), 0)
  }
  assert.equal(writes, 0)
  enabled = true
  let box = await enter(guest, filmPath)
  assert.match(await box.textContent(), /Posting as Guest/)
  await box.getByLabel('Title').fill('A museum-sized robot')
  await box.getByLabel('The pitch').fill('A tower and a painting assemble into a robot.')
  await box.getByRole('button', { name: 'Submit idea' }).click()
  await box.getByText('Submitted for review.').waitFor()
  assert.equal(await box.getByRole('heading', { name: 'A museum-sized robot' }).count(), 0)
  assert.equal(await box.getByRole('button', { name: /God Mode/ }).count(), 0)

  const moderator = await browser.newPage({ viewport: { width: 820, height: 900 } })
  await login(moderator, 'moderator')
  box = await enter(moderator, filmPath)
  await box.getByRole('region', { name: 'Guest ideas awaiting review' }).getByRole('button', { name: 'Publish suggestion' }).click()
  const god = box.getByRole('button', { name: 'God Mode for A museum-sized robot' })
  await god.waitFor()
  assert.equal(await god.getAttribute('aria-pressed'), 'false')
  await god.click()
  await box.getByText('God Mode enabled.').waitFor()
  await box.locator('[aria-label="God Mode for A museum-sized robot"][aria-pressed="true"]').waitFor()
  await god.click()
  await box.getByText('God Mode off.').waitFor()
  await box.locator('[aria-label="God Mode for A museum-sized robot"][aria-pressed="false"]').waitFor()

  const member = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await login(member, 'neighbor')
  box = await enter(member, filmPath)
  await box.getByText('A museum-sized robot', { exact: true }).waitFor()
  assert.equal(await box.getByRole('button', { name: /God Mode/ }).count(), 0)
  await box.getByRole('button', { name: /^Support A museum-sized robot/ }).click()
  const supported = box.getByRole('button', { name: 'Support A museum-sized robot (1)' })
  await supported.waitFor()
  assert.equal(await supported.getAttribute('aria-pressed'), 'true')

  box = await enter(member, '/collective')
  assert.equal(await box.getByRole('heading', { name: 'A museum-sized robot' }).count(), 0)
  assert.match(await box.textContent(), /Posting as neighbor/)
  await box.getByLabel('Title').fill('A city inside a teacup')
  await box.getByLabel('Your idea').fill('Paint the tea leaves as little parks.')
  await box.getByRole('button', { name: 'Submit idea' }).click()
  await box.getByText('Idea posted.').waitFor()
  await box.getByRole('heading', { name: 'A city inside a teacup' }).waitFor()
  assert.match(await box.textContent(), /neighbor · Human account/)
  console.log('Rainbow board ideas: guest, admin, member, two boards, three widths OK')
} finally {
  await browser?.close()
  site?.kill()
  upstream.close()
}
