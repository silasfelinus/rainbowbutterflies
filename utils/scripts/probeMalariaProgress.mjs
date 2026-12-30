import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { MALARIA_STAGES, malariaStage, malariaUnlockedStage } from '../malariaProgressRules.ts'

const memberships = new Map()
const visits = new Map([['first', MALARIA_STAGES[0].slice(0, -1)], ['second', []]])
const stageOneFinal = MALARIA_STAGES[0].at(-1)
const stageTwoFirst = MALARIA_STAGES[1][0]
const stageTwoFinal = MALARIA_STAGES[1].at(-1)
const stageThreeFirst = MALARIA_STAGES[2][0]
const legacy = MALARIA_STAGES[2].at(-1)
const upstream = createServer(async (req, res) => {
  res.setHeader('content-type', 'application/json')
  const reply = data => res.end(JSON.stringify({ success: true, data }))
  const body = async () => JSON.parse(Buffer.concat(await Array.fromAsync(req)).toString())
  if (req.url === '/api/auth/first-party/password') {
    const { username } = await body()
    return res.end(JSON.stringify({ success: true, user: { id: username === 'first' ? 41 : 42, username }, delegationToken: username }))
  }
  if (req.url === '/api/v1/mission/pitch-unlocks') return reply({ unlocks: [{ slug: legacy, unlockedOn: '2026-01-01', suggestionCount: 1 }] })
  const account = req.headers.authorization?.replace('Bearer ', '')
  if (req.url.startsWith('/api/v1/mission/rainbow-club') && visits.has(account)) {
    const invitation = { title: 'Super Secret Rainbow Club', pitch: 'This is your invitation.' }
    const deny = () => { res.statusCode = 404; return res.end('{}') }
    let state = memberships.get(account)
    if (req.url.endsWith('?badge=1') && req.method === 'GET') return reply({ member: state === 'joined' })
    if (visits.get(account).length !== MALARIA_STAGES.flat().length) return deny()
    if (req.method === 'GET') return reply(state ? { state, ...invitation } : { state: 'clue', clue: 'The bird that takes the night shift.' })
    const entry = await body()
    if (entry.join && state === 'invited') state = 'joined'
    else if (typeof entry.name === 'string' && entry.name.trim().toLowerCase() === 'night heron') state = 'invited'
    else return deny()
    memberships.set(account, state)
    return reply({ state, ...invitation })
  }
  if (req.url !== '/api/v1/mission/vibe-progress' || !visits.has(account)) {
    res.statusCode = 403
    return res.end('{}')
  }
  const visited = visits.get(account)
  if (req.method === 'POST') {
    const { slug } = await body()
    if (malariaStage(slug) > malariaUnlockedStage(visited)) {
      res.statusCode = 403
      return res.end('{}')
    }
    if (!visited.includes(slug)) visited.push(slug)
  }
  return reply({ visited })
})
upstream.listen(0, '127.0.0.1')
await once(upstream, 'listening')
const reserve = createServer().listen(0, '127.0.0.1')
await once(reserve, 'listening')
const port = reserve.address().port
await new Promise(resolve => reserve.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production', NUXT_PUBLIC_SITE_URL: base,
    NUXT_RAINBOW_SESSION_SECRET: randomBytes(48).toString('hex'), NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + upstream.address().port },
})
const path = slug => '/malaria/' + slug
let browser
try {
  for (let i = 0; ; i++) {
    if ((await fetch(base + '/api/health').catch(() => null))?.ok) break
    assert.ok(i < 100, 'Built app starts')
    await wait(150)
  }
  assert.equal((await fetch(base + '/api/mission/secret-vibes/clues/sticky-note')).status, 410)
  assert.equal((await fetch(base + '/api/mission/secret-vibes/' + stageTwoFirst + '?clue=sticky-note')).status, 200)
  assert.equal((await fetch(base + '/api/mission/secret-vibes/' + legacy)).status, 200)
  assert.equal((await fetch(base + '/api/mission/rainbow-club')).status, 404)
  let signedClub
  for (const slug of MALARIA_STAGES.slice(1).flat()) {
    const response = await fetch(base + '/api/mission/secret-vibes/' + slug)
    assert.equal(response.status, 200, slug)
    assert.equal((await response.json()).data.slug, slug)
  }
  const bot = await fetch(base + path(stageThreeFirst), { headers: { 'user-agent': 'facebookexternalhit/1.1' } })
  assert.equal(bot.status, 200)
  const html = await bot.text()
  assert.match(html, /property="og:title"[^>]+content="[^"]*Against Malaria/)
  assert.match(html, /rel="canonical"[^>]+href="[^"]+malaria\/roaring-twenties/)
  assert.equal(visits.get('first').length, MALARIA_STAGES[0].length - 1)
  assert.equal(visits.get('second').length, 0)
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  for (const slug of [stageTwoFirst, stageThreeFirst]) {
    assert.equal((await guest.goto(base + path(slug))).status(), 200)
    await guest.locator(`[data-vibe="vault-${slug}"]`).waitFor()
    await guest.getByRole('button', { name: 'Share' }).click()
    const shared = new URL(await guest.getByRole('textbox', { name: 'Link to this vibe' }).inputValue())
    assert.equal(shared.origin + shared.pathname, base + path(slug))
  }
  await guest.goto(base + '/malaria')
  await guest.getByRole('link', { name: 'Sign in to save your visits' }).waitFor()
  assert.equal(await guest.locator(`a[href="${path(stageTwoFirst)}"]`).count(), 0)
  await guest.close()

  for (const [width, account] of [[390, 'first'], [820, 'second']]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: true })
    const gallery = () => page.goto(base + '/malaria')
    await gallery()
    await page.getByRole('link', { name: 'Sign in to save your visits' }).waitFor()
    assert.ok(await page.getByRole('link', { name: /just donate/i }).isVisible())
    const auth = await page.evaluate(async username => (await fetch('/api/auth/login', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password: 'fixture' }),
    })).status, account)
    assert.equal(auth, 200)
    assert.equal(await page.evaluate(() => fetch('/api/mission/rainbow-club').then(r => r.status)), 404)
    await gallery()
    await page.getByRole('heading', { name: 'Stage 2 Locked' }).waitFor()
    assert.equal(await page.locator(`a[href="${path(stageTwoFirst)}"]`).count(), 0)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    assert.equal(overflow, false)
    const inspect = () => page.evaluate(() => fetch('/api/mission/vibe-progress').then(r => r.json()))
    const visit = async slug => {
      const post = page.waitForResponse(response => response.url().endsWith('/api/mission/vibe-progress') && response.request().method() === 'POST')
      await page.goto(base + path(slug))
      assert.ok((await post).ok())
      // Vibe routes use the focused layout, without the ordinary app frame.
      if (slug === stageOneFinal) {
        await page.locator('main').first().waitFor({ state: 'visible' })
        assert.equal(await page.locator('.app-frame').count(), 0, 'Public vibe routes omit the ordinary navigation frame')
      }
    }
    if (account === 'first') {
      await visit(stageOneFinal)
      await visit(stageOneFinal)
      assert.equal((await inspect()).stages[0].pitches.filter(p => p.visited).length, 26)
      await gallery()
      await page.locator(`a[href="${path(stageTwoFirst)}"]`).waitFor()
      assert.equal(await page.locator(`a[href="${path(stageThreeFirst)}"]`).count(), 0)
      await visit(stageTwoFirst)
      // Seed remaining earlier visits in the test stand-in, then exercise real
      // navigation + recording for the final stage-two pitch.
      visits.get(account).push(...MALARIA_STAGES[1].slice(1, -1))
      await visit(stageTwoFinal)
      await gallery()
      await page.locator(`a[href="${path(stageThreeFirst)}"]`).waitFor()
      assert.equal((await inspect()).completed, false)
      visits.get(account).push(...MALARIA_STAGES[2].slice(1))
      await visit(stageThreeFirst)
      assert.equal((await inspect()).completed, true)
      await gallery()
      await page.getByText('One last Post-it').click()
      await page.getByText('The bird that takes the night shift.').waitFor()
      await page.getByRole('textbox', { name: 'The name' }).fill('Wrong bird')
      await page.getByRole('button', { name: 'Try the name' }).click()
      await page.getByText('That didn’t open anything.').waitFor()
      await page.getByRole('textbox', { name: 'The name' }).fill(' Night Heron ')
      await page.getByRole('button', { name: 'Try the name' }).click()
      await page.getByRole('heading', { name: 'Super Secret Rainbow Club' }).waitFor()
      assert.equal(await page.getByRole('img', { name: 'Rainbow Club member' }).count(), 0)
      await page.getByText('Share a view-only link').click()
      signedClub = await page.locator('#club-view-link').inputValue()
      assert.equal(memberships.get('first'), 'invited')
      await page.getByRole('button', { name: 'Join the club' }).click()
      await page.getByText('You joined.', { exact: false }).waitFor()
      await page.reload()
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('img', { name: 'Rainbow Club member' }).waitFor()
    } else {
      await page.goto(base + path(stageThreeFirst))
      await page.locator(`[data-vibe="vault-${stageThreeFirst}"]`).waitFor()
      assert.equal(visits.get(account).length, 0)
      const state = await inspect()
      assert.ok(state.stages.every(stage => stage.pitches.every(p => !p.visited)))
      assert.equal(state.completed, false)
      assert.equal(await page.getByText('One last Post-it').count(), 0)
      assert.equal(await page.getByRole('img', { name: 'Rainbow Club member' }).count(), 0)
      assert.equal(state.stages[2].pitches.find(p => p.slug === legacy).accessible, true)
    }
    await page.close()
  }
  assert.ok(signedClub)
  const invitation = new URL(signedClub)
  const token = invitation.searchParams.get('offer')
  assert.ok(token && !token.includes('first') && invitation.origin === base)
  const viewer = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  assert.equal((await viewer.goto(signedClub)).status(), 200)
  await viewer.getByRole('heading', { name: 'Super Secret Rainbow Club' }).waitFor()
  assert.equal(await viewer.getByRole('button', { name: 'Join the club' }).count(), 0)
  assert.equal(await viewer.getByText('The bird that takes the night shift.').count(), 0)
  assert.equal(await viewer.evaluate(() => fetch('/api/mission/rainbow-club?badge=1').then(r => r.json()).then(v => v.member)), false)
  await viewer.close()
  for (const url of [base + '/malaria/club-invitation', signedClub + 'tamper']) {
    const unavailable = await fetch(url)
    assert.equal(unavailable.status, 404)
    assert.doesNotMatch(await unavailable.text(), /Super Secret Rainbow Club|night shift/)
  }
  assert.equal(memberships.get('second'), undefined)
  console.log('Malaria: 94 public direct ordinary links, crawler SSR, guest mobile, staged accounts, read-only Club and denied forged URLs.')
} finally {
  await browser?.close()
  app.kill()
  upstream.close()
}
