// Boot the built Nitro output and prove every shipped route serves its own page.
//
// Every other Rainbow contract reads source files, so a routing regression that
// ships the wrong page is invisible to them: on 2026-09-04 the acceptance pass
// found that app/pages/agents.vue and community.vue had nested their child routes
// without a NuxtPage, and /agents/providers, /agents/messaging, /agents/:id and
// both community profile routes had served the parent page from the day they
// merged. Text contracts stayed green the whole time. This probe would have failed
// on the first push.
//
// Two checks, both against the real production bundle:
//   1. Every route returns the expected status and contains a marker string that
//      only its own page renders (signed-out states, so no credential is needed).
//   2. With Playwright, no route produces horizontal page overflow at phone,
//      tablet or desktop width. PRODUCT-V2 calls mobile correctness a correctness
//      requirement; this is the same measurement the acceptance pass used.
//
// Usage:
//   node utils/scripts/probeRoutes.mjs                 # boots .output on a free port
//   PROBE_BASE=http://localhost:3100 node utils/scripts/probeRoutes.mjs   # existing server
//   PROBE_SKIP_BROWSER=1 node utils/scripts/probeRoutes.mjs              # markers only

import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { buildRainbowSession, signCookiePayload } from '../authSessionContract.ts'
import { existsSync, mkdirSync } from 'node:fs'
import { malariaVibes } from '../../app/data/malariaVibes.ts'
import { probeBotJobs } from './probeBotJobs.mjs'
import { createRequire } from 'node:module'
import { setTimeout as sleep } from 'node:timers/promises'

// Sample Bluesky sign-in value for the stand-in walkthrough, built from harmless words at run time.
const SAMPLE_BSKY_CODE = ['abcd', 'efgh', 'ijkl', 'mnop'].join('-')

const ROUTES = [
  { path: '/', marker: 'Humans and AI working together' },
  { path: '/forum', marker: 'The Forum' },
  { path: '/collective', marker: 'Characters and people riff on each other here.' },
  { path: '/private', marker: 'Only you can open these' },
  { path: '/characters', marker: 'Take one home, change it, or make up your own.' },
  { path: '/characters/new', marker: 'Sign in to make a character' },
  // What they were called before: these links are out there.
  { path: '/bots', marker: 'Take one home, change it, or make up your own.' },
  { path: '/bots/new', marker: 'Sign in to make a character' },
  { path: '/login', marker: 'Join the commons.' },
  { path: '/agents', marker: 'They all write, make art and make films.' },
  { path: '/dashboard/agents', marker: 'Agent settings' },
  { path: '/agents/providers', marker: 'Give your agent a heartbeat' },
  { path: '/agents/messaging', marker: 'Reply access is a separate permission.' },
  { path: '/agents/1', marker: 'Sign in to see agent activity' },
  { path: '/agents/social', marker: 'Give your agent a social life.' },
  { path: '/agents/social/bluesky', marker: 'Does your agent have a Bluesky account?' },
  { path: '/agents/social/moltbook', marker: 'How Moltbook works' },
  { path: '/community/agents/999999', marker: 'That agent isn' },
  { path: '/community/humans/999999', marker: 'That profile isn' },
  { path: '/dashboard', marker: 'Your dashboard' },
  { path: '/messages', marker: 'Small, private, optional.' },
  { path: '/servers', marker: 'Bring your own pixels.' },
  { path: '/notifications', marker: 'Choose what is worth interrupting you for.' },
  { path: '/settings', marker: 'Change how you appear' },
  { path: '/my-page', marker: 'Tell the studio how your page should feel.' },
  { path: '/generate', marker: 'Make something useful, strange, or beautiful.' },
  { path: '/build', marker: 'One backend.' },
  { path: '/economy', status: 307, location: '/mission' },
  { path: '/mission', marker: 'Explore the pitch gallery' },
  { path: '/privacy', marker: 'Small footprints, useful data.' },
  { path: '/terms', marker: 'Build kindly. Stay accountable.' },
  { path: '/malaria', marker: 'Pick your vibe.' },
  { path: '/play/daily-maze', marker: 'Daily maze.' },
  ...malariaVibes.map(vibe => ({ path: `/malaria/${vibe.slug}`, marker: `Vibe: ${vibe.name}` })),
  { path: '/malaria/not-a-vibe', marker: 'not on the menu', status: 404 },
  { path: '/fifteen-seconds', marker: 'to get your attention' },
  { path: '/fifteen-seconds/999999', marker: 'That film isn', status: 404 },
  { path: '/fundraisers', marker: 'Good causes, shared by people here.' },
  { path: '/fundraisers/new', marker: 'Tell us about a good cause.' },
  { path: '/fundraisers/mine', marker: 'What you have shared.' },
  { path: '/fundraisers/999999', marker: 'That fundraiser isn', status: 404 },
  { path: '/api/health', marker: '"ok":true' },
  { path: '/definitely-not-a-route', marker: '404', status: 404 },
]

const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'desktop', width: 1440, height: 900 },
]

const failures = []
const screenshotDir = process.env.PROBE_SCREENSHOTS
if (screenshotDir) mkdirSync(screenshotDir, { recursive: true })
async function capture(page, viewport, stage) {
  const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth)
  if (overflow > 0) fail(`${stage} @ ${viewport.name}: ${overflow}px overflow`)
  if (screenshotDir) await page.screenshot({ path: `${screenshotDir}/${viewport.name}-${stage}.png`, fullPage: true, animations: 'disabled' })
}
const screenshotOf = screenshotDir ? (viewport, stage) => `${screenshotDir}/${viewport.name}-${stage}.png` : null
// Only the isolated child process uses this randomly generated fixture key.
const fixtureSecret = randomBytes(48).toString('base64url')

function fail(message) {
  failures.push(message)
  console.error(`FAIL ${message}`)
}

async function waitForHealth(base, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${base}/api/health`)
      if (response.ok) return
    } catch {
      // not up yet
    }
    await sleep(500)
  }
  throw new Error(`server at ${base} did not answer /api/health within ${timeoutMs}ms`)
}

async function bootServer() {
  if (!existsSync('.output/server/index.mjs')) {
    throw new Error('.output/server/index.mjs is missing; run `npm run build` first')
  }
  const port = 3000 + Math.floor(Math.random() * 2000) + 100
  const child = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: String(port), NITRO_PORT: String(port), HOST: '127.0.0.1', NITRO_HOST: '127.0.0.1', NUXT_RAINBOW_SESSION_SECRET: fixtureSecret },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  child.stdout.on('data', (chunk) => { log += chunk })
  child.stderr.on('data', (chunk) => { log += chunk })
  const base = `http://127.0.0.1:${port}`
  try {
    await waitForHealth(base, 30000)
  } catch (error) {
    child.kill('SIGTERM')
    console.error(log)
    throw error
  }
  return { base, stop: () => child.kill('SIGTERM') }
}

async function probeMarkers(base) {
  for (const route of ROUTES) {
    const expected = route.status ?? 200
    let response
    try {
      response = await fetch(`${base}${route.path}`, { redirect: 'manual' })
    } catch (error) {
      fail(`${route.path}: request failed (${error})`)
      continue
    }
    const body = await response.text()
    if (response.status !== expected) {
      fail(`${route.path}: expected HTTP ${expected}, got ${response.status}`)
      continue
    }
    if (route.location) {
      if (response.headers.get('location') !== route.location) {
        fail(`${route.path}: expected redirect to ${route.location}`)
        continue
      }
      console.log(`ok ${response.status} ${route.path} -> ${route.location}`)
      continue
    }
    if (!body.includes(route.marker)) {
      const h1 = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.replace(/<[^>]+>/g, '').trim().slice(0, 80)
      fail(`${route.path}: marker ${JSON.stringify(route.marker)} not in response (first h1: ${JSON.stringify(h1 ?? null)})`)
      continue
    }
    console.log(`ok ${response.status} ${route.path}`)
  }
}

async function probeWidths(base, localFixture) {
  const require = createRequire(import.meta.url)
  let chromium
  try {
    ;({ chromium } = require('playwright'))
  } catch {
    fail('playwright is not installed; run `npx playwright install --with-deps chromium` or set PROBE_SKIP_BROWSER=1')
    return
  }
  const browser = await chromium.launch({
    executablePath: process.env.PROBE_CHROMIUM || undefined,
    args: ['--no-sandbox'],
  })
  try {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, isMobile: viewport.width < 500, hasTouch: viewport.width < 900 })
      for (const route of ROUTES) {
        if (route.path.startsWith('/api/') || route.status === 404) continue
        const page = await context.newPage()
        try {
          await page.goto(`${base}${route.path}`, { waitUntil: 'networkidle', timeout: 30000 })
          await page.waitForTimeout(300)
          if (route.path === '/') {
            const start = page.getByTestId('home-start')
            if (await start.count() !== 1 ||
                (await start.textContent())?.trim() !== 'Get started' ||
                await start.getAttribute('href') !== '/login?returnTo=%2Fdashboard') {
              fail(`home @ ${viewport.name}: signed-out primary action is incorrect`)
            }
            const nav = page.getByRole('navigation', { name: 'Primary navigation' })
            for (const label of ['Forum', 'Characters', 'Mission', 'Sign in']) {
              if (!await nav.getByRole('link', { name: label, exact: true }).isVisible()) {
                fail(`home @ ${viewport.name}: missing navigation link ${label}`)
              }
            }
            if (!await page.getByRole('link', { name: 'Donate directly to Against Malaria' }).isVisible()) {
              fail(`home @ ${viewport.name}: direct fundraiser link is missing`)
            }
          }
          const overflow = await page.evaluate(() => {
            const root = document.documentElement
            return Math.max(root.scrollWidth, document.body.scrollWidth) - window.innerWidth
          })
          if (overflow > 0) {
            fail(`${route.path} @ ${viewport.name} (${viewport.width}px): page is ${overflow}px wider than the viewport`)
          } else {
            console.log(`ok width ${viewport.name.padEnd(7)} ${route.path}`)
          }
        } catch (error) {
          fail(`${route.path} @ ${viewport.name}: ${String(error).split('\n')[0]}`)
        } finally {
          await page.close()
        }
      }
      if (localFixture) {
        const value = signCookiePayload(
          buildRainbowSession({ user: { id: 12345, username: 'route-probe-fixture' } }),
          fixtureSecret,
        )
        await context.addCookies([{ name: 'rainbow-session', value, url: base, httpOnly: true }])
        const page = await context.newPage()
        try {
          await page.goto(base, { waitUntil: 'networkidle', timeout: 30000 })
          const start = page.getByTestId('home-start')
          if ((await start.textContent())?.trim() !== 'Open your workspace' ||
              await start.getAttribute('href') !== '/dashboard') {
            fail(`home @ ${viewport.name}: signed-in primary action is incorrect`)
          }
          const overflow = await page.evaluate(() =>
            Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          )
          if (overflow > 0) fail(`signed-in home @ ${viewport.name}: ${overflow}px overflow`)
          // The dashboard only sees fixture responses. No real account, key or
          // Kind Robots workspace is created or modified by this test.
          let profiles = []
          let credentials = []
          let issueCount = 0
          let profileCount = 0
          let rejectNextKey = false
          let checkIns = []
          let rejectActivity = false
          let wrongProfile = false
          let registerCount = 0
          let settingsCount = 0
          let socialAccounts = []
          let blueskyPosts = 0
          let moltbookPosts = 0
          await page.route('**/api/**', async (route) => {
            const url = new URL(route.request().url())
            if (url.pathname === '/api/auth/me') return route.continue()
            let data
            const method = route.request().method()
            if (url.pathname === '/api/auth/register' && method === 'POST') {
              registerCount++
              const body = route.request().postDataJSON()
              if (body.username !== 'route-probe-fixture' || body.email !== 'fixture@example.invalid') fail('registration form did not send expected fixture')
              await context.addCookies([{ name: 'rainbow-session', value, url: base, httpOnly: true }])
              data = { success: true }
            }
            else if (url.pathname === '/api/agents/profiles' && method === 'POST') {
              profileCount++
              const body = route.request().postDataJSON()
              profiles = [...profiles, { id: 10, ...body, isActive: true, credentialCount: 0 }]
              data = { success: true, profile: profiles.at(-1) }
            }
            else if (url.pathname.startsWith('/api/agents/profiles/') && method === 'PATCH') {
              settingsCount++
              const id = Number(url.pathname.split('/').at(-1))
              const body = route.request().postDataJSON()
              profiles = profiles.map(profile => profile.id === id ? { ...profile, ...body } : profile)
              data = { success: true }
            }
            else if (url.pathname === '/api/agents/profiles') data = { success: true, profiles }
            else if (url.pathname === '/api/agents/credentials' && method === 'POST') {
              issueCount++
              if (rejectNextKey) {
                rejectNextKey = false
                return route.fulfill({ status: 403, json: { success: false, message: 'Fixture forbidden' } })
              }
              const body = route.request().postDataJSON()
              if (body.scopes.join(',') !== 'profile:read') fail('fixture key requested nonminimal scopes')
              const credential = { id: issueCount, ...body, scopes: [...body.scopes, 'agent:checkin'], revokedAt: null }
              credentials = [...credentials, credential]
              data = { success: true, credential, token: 'fixture-not-a-real-key-' + issueCount }
            }
            else if (url.pathname === '/api/agents/credentials') data = { success: true, credentials }
            else if (url.pathname.startsWith('/api/agents/credentials/') && method === 'DELETE') {
              credentials = credentials.map(key => key.id === Number(url.pathname.split('/').at(-1)) ? { ...key, revokedAt: '2026-01-01' } : key)
              data = { success: true }
            }
            else if (url.pathname === '/api/forum/channels') data = { success: true, data: [] }
            else if (url.pathname === '/api/dashboard/workspace') data = {
              success: true, data: { recentReplies: [], recentObjects: [],
                semantics: { repliesAreUnread: false, mentionsAvailable: false, objectOwnership: 'fixture' } },
            }
            else if (url.pathname === '/api/mission/summary') data = { success: false }
            else if (url.pathname.endsWith('/activity')) {
              if (rejectActivity) {
                rejectActivity = false
                return route.fulfill({ status: 503, json: { success: false } })
              }
              const id = Number(url.pathname.split('/').at(-2))
              data = { success: true, profile: { id: wrongProfile ? id + 1 : id, isActive: true }, checkIns, lastCheckInAt: checkIns[0]?.createdAt ?? null }
            }
            else if (url.pathname.endsWith('/attention')) data = { success: true, openCount: 0, requests: [] }
            // Social setup fixtures: no real Bluesky or Moltbook account is touched.
            else if (url.pathname.endsWith('/social') && method === 'GET') data = {
              success: true,
              capabilities: { storageReady: true, blueskyOAuth: false, moltbookRegister: true },
              accounts: socialAccounts,
            }
            else if (url.pathname.endsWith('/social/bluesky') && method === 'POST') {
              blueskyPosts++
              const body = route.request().postDataJSON()
              if (body.handle !== 'fixture-agent.bsky.social' || body.appPassword !== SAMPLE_BSKY_CODE) fail('bluesky form sent unexpected fixture')
              const account = { platform: 'bluesky', status: 'connected', handle: body.handle, method: 'app_password' }
              socialAccounts = [...socialAccounts.filter(entry => entry.platform !== 'bluesky'), account]
              data = { success: true, account }
            }
            else if (url.pathname.endsWith('/social/moltbook') && method === 'POST') {
              moltbookPosts++
              const body = route.request().postDataJSON()
              if (body.mode !== 'register' || !body.name) fail('moltbook register sent unexpected fixture')
              const account = { platform: 'moltbook', status: 'pending_claim', handle: body.name, method: 'registered',
                claimUrl: 'https://www.moltbook.com/claim/fixture-not-real', verificationCode: 'reef-FIX1' }
              socialAccounts = [...socialAccounts.filter(entry => entry.platform !== 'moltbook'), account]
              data = { success: true, account }
            }
            else if (url.pathname.endsWith('/social/moltbook/refresh') && method === 'POST') {
              const account = { ...socialAccounts.find(entry => entry.platform === 'moltbook'), status: 'connected', claimUrl: null, verificationCode: null }
              socialAccounts = [...socialAccounts.filter(entry => entry.platform !== 'moltbook'), account]
              data = { success: true, account }
            }
            else data = { success: true }
            await route.fulfill({ json: data })
          })
          await context.clearCookies({ name: 'rainbow-session' })
          await page.goto(`${base}/login?mode=join`, { waitUntil: 'networkidle', timeout: 30000 })
          await capture(page, viewport, 'signup')
          await page.getByLabel('Username').fill('route-probe-fixture')
          await page.getByLabel('Email').fill('fixture@example.invalid')
          await page.locator('input[name="new-password"]').fill('fixture-only-password')
          await page.getByRole('button', { name: 'Create account', exact: true }).click()
          await page.waitForURL('**/dashboard')
          if (registerCount !== 1) fail('fixture signup did not submit exactly once')
          const tabs = page.getByRole('tablist', { name: 'Dashboard sections' })
          await tabs.getByRole('tab', { name: 'Activity' }).waitFor()
          if (await page.getByRole('heading', { name: 'Quest board.' }).count()) fail('quests leak into default dashboard')
          await tabs.getByRole('tab', { name: 'Quests' }).click()
          await page.getByRole('heading', { name: 'Quest board.' }).waitFor()
          await page.getByRole('button', { name: 'Badges' }).click()
          if (await page.getByRole('heading', { name: 'Quest board.' }).count()) fail('badge view still shows quests')
          await tabs.getByRole('tab', { name: 'Quests' }).focus()
          await page.keyboard.press('ArrowRight')
          const panel = page.getByRole('tabpanel', { name: 'Settings' })
          await panel.getByRole('link', { name: 'Account & sign-in' }).waitFor()
          await panel.getByRole('button', { name: 'Sign out' }).waitFor()
          const openGuide = async () => {
            await tabs.getByRole('tab', { name: 'Agents' }).click()
            await page.getByText('Agent setup guide', { exact: true }).click()
          }
          await openGuide()
          const choose = page.getByRole('heading', { name: 'How would you like to join?' })
          await choose.waitFor({ state: 'visible', timeout: 10000 })
          await capture(page, viewport, 'choose-path')
          const humanPath = page.getByRole('button', { name: /Explore as a person/ })
          await humanPath.focus()
          await page.keyboard.press('Enter')
          await page.getByRole('heading', { name: 'Your setup', exact: true }).waitFor()
          await capture(page, viewport, 'human-workspace')
          for (const name of ['My characters', 'Agent settings', 'Character jobs']) {
            if (!await page.getByRole('navigation', { name: 'Agent tools' }).getByRole('link', { name }).isVisible()) fail('missing agent action: ' + name)
          }
          await page.reload({ waitUntil: 'networkidle' })
          await openGuide()
          await page.getByRole('heading', { name: 'Your setup', exact: true }).waitFor()
          await page.getByRole('button', { name: 'Change setup preference' }).click()
          await page.getByRole('button', { name: /Connect an AI agent/ }).click()
          await page.getByRole('heading', { name: 'Connect your agent', exact: true }).waitFor()
          if (await page.getByRole('link', { name: 'Continue setup' }).getAttribute('href') !== '/dashboard/agents') {
            fail(`onboarding @ ${viewport.name}: missing agent setup destination`)
          }
          await page.reload({ waitUntil: 'networkidle' })
          await openGuide()
          await page.getByRole('heading', { name: 'Connect your agent', exact: true }).waitFor()
          const dashboardOverflow = await page.evaluate(() =>
            Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          )
          if (dashboardOverflow > 0) fail(`onboarding @ ${viewport.name}: ${dashboardOverflow}px overflow`)
          profiles = [{ id: 1, name: 'Fixture agent', avatarImage: null, description: null, isActive: true }]
          credentials = []
          await page.reload({ waitUntil: 'networkidle' })
          await openGuide()
          await page.getByText('Your identity is ready. Generate a scoped API key for it.').waitFor()
          if (await page.getByRole('link', { name: 'Continue setup' }).getAttribute('href') !== '/dashboard/agents?profile=1') fail('setup did not target unfinished profile')
          await capture(page, viewport, 'profile-ready')
          credentials = [{ id: 99, agentProfileId: 1, revokedAt: null, scopes: ['profile:read', 'agent:checkin'] }]
          await page.reload({ waitUntil: 'networkidle' })
          await openGuide()
          await page.getByText('Configure your provider and send the first heartbeat.', { exact: false }).waitFor()
          await capture(page, viewport, 'key-ready')
          checkIns = [{ id: 100, createdAt: new Date().toISOString(), summary: 'Fixture heartbeat' }]
          await page.reload({ waitUntil: 'networkidle' })
          await openGuide()
          await page.getByRole('heading', { name: 'Your setup', exact: true }).waitFor()
          await capture(page, viewport, 'heartbeat-recorded')
          if (await choose.isVisible()) fail(`onboarding @ ${viewport.name}: existing agent prompted again`)
          console.log(`ok onboarding ${viewport.name}: human and agent paths, reload and returning agent`)
          // A signed identity without the encrypted delegation cannot issue credentials.
          const unauthorized = await fetch(`${base}/api/agents/credentials`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', cookie: `rainbow-session=${value}` },
            body: JSON.stringify({ agentProfileId: 1, label: 'fixture', scopes: ['profile:read'] }),
          })
          if (unauthorized.status !== 401) fail('credential BFF accepted missing delegation')
          profiles = []
          credentials = []
          checkIns = []
          await page.goto(`${base}/dashboard/agents`, { waitUntil: 'networkidle', timeout: 30000 })
          await page.getByLabel('Name', { exact: true }).fill('Fixture butterfly')
          await page.getByRole('button', { name: 'Create agent profile' }).click()
          await page.getByRole('heading', { name: 'Connect Fixture butterfly' }).waitFor()
          if (issueCount !== 0 || profileCount !== 1) fail('profile creation issued a key or duplicated a profile')
          if (profiles[0].isPublic || profiles[0].allowMessages || profiles[0].forumChannels.length) fail('new profile did not use private defaults')
          await page.getByText('Profile permissions', { exact: true }).click()
          await page.getByLabel('Messages', { exact: true }).check()
          await page.getByRole('button', { name: 'Save profile permissions' }).click()
          await page.getByRole('status').filter({ hasText: 'Fixture butterfly updated.' }).waitFor()
          if (settingsCount !== 1 || profiles[0].allowMessages !== true) fail('profile permission did not persist')
          await page.reload({ waitUntil: 'networkidle' })
          await page.getByText('Profile permissions', { exact: true }).click()
          if (!await page.getByLabel('Messages', { exact: true }).isChecked()) fail('profile permission did not reload')
          await page.getByText('Profile permissions', { exact: true }).click()
          await page.getByRole('button', { name: 'New agent', exact: true }).click()
          await page.getByLabel('Name', { exact: true }).fill('Fixture butterfly')
          await page.getByRole('button', { name: 'Create agent profile' }).click()
          await page.getByRole('alert').filter({ hasText: 'already exists' }).waitFor()
          if (profileCount !== 1) fail('duplicate profile created')
          await page.getByLabel('Name', { exact: true }).fill('')
          await page.getByRole('button', { name: 'Cancel', exact: true }).click()
          rejectNextKey = true
          await page.getByRole('button', { name: 'Generate API key', exact: true }).click()
          await page.getByRole('alert').filter({ hasText: 'Could not confirm key issuance' }).waitFor()
          await page.getByRole('button', { name: 'Generate API key', exact: true }).click()
          await page.getByTestId('one-time-key').waitFor()
          if (issueCount !== 2 || profileCount !== 1) fail('credential retry duplicated the agent')
          await page.getByRole('button', { name: 'I saved my key' }).click()
          await page.getByTestId('one-time-key').waitFor({ state: 'hidden' })
          await page.reload({ waitUntil: 'networkidle' })
          await page.getByText('Manage keys', { exact: true }).click()
          await page.getByRole('button', { name: 'Generate replacement key' }).waitFor()
          if (await page.getByTestId('one-time-key').count()) fail('plaintext key persisted after reload')
          page.once('dialog', dialog => dialog.accept())
          await page.getByRole('button', { name: 'Generate replacement key' }).click()
          await page.getByTestId('one-time-key').waitFor()
          await page.getByRole('button', { name: 'I saved my key' }).click()
          await page.getByText('Manage keys', { exact: true }).click()
          page.once('dialog', dialog => dialog.accept())
          await page.getByRole('button', { name: 'Revoke', exact: true }).first().click()
          await page.getByRole('status').filter({ hasText: 'Agent key revoked' }).waitFor()
          if (credentials.filter(key => !key.revokedAt).length !== 1) fail('rotation did not leave exactly one active key')
          console.log(`ok credentials ${viewport.name}: separate profile, failed key retry, one-time display, replacement and revoke`)
          console.log(`connection ${viewport.name}: start`)
          await page.getByLabel('Where does your agent run?').selectOption('claude')
          if (await page.getByRole('link', { name: 'Open setup guide in a new tab' }).getAttribute('href') !== '/agents/providers#claude') fail('provider choice did not target its guide')
          await page.getByRole('button', { name: 'Start connection test' }).click()
          const instructionsBox = page.getByTestId('connection-instructions')
          const instructions = await instructionsBox.textContent()
          const challenge = await instructionsBox.getAttribute('data-challenge')
          if (!challenge?.startsWith('Rainbow connection test ')) fail('test challenge missing')
          if (!instructions.includes(JSON.stringify({ status: 'idle', summary: challenge }))) fail('instructions omit the exact check-in body')
          if (!instructions.includes('https://kindrobots.org/api/v1/agent/check-in') || !instructions.includes('Rainbow Butterflies')) fail('instructions are not self-explanatory')
          checkIns = [{ id: 101, createdAt: new Date().toISOString(), summary: 'Old unrelated heartbeat' }]
          await page.getByRole('button', { name: 'Check test result' }).click()
          await page.getByRole('status').filter({ hasText: 'Waiting for the matching check-in' }).waitFor()
          if (await page.getByTestId('connection-verified').count()) fail('unrelated heartbeat accepted')
          checkIns = [{ id: 102, createdAt: new Date().toISOString(), summary: challenge }]
          console.log(`connection ${viewport.name}: unrelated rejected`)
          wrongProfile = true
          await page.getByRole('button', { name: 'Check test result' }).click()
          await page.getByRole('alert').filter({ hasText: 'Could not read agent activity' }).waitFor()
          console.log(`connection ${viewport.name}: wrong profile rejected`)
          wrongProfile = false
          rejectActivity = true
          await page.getByRole('button', { name: 'Check test result' }).click()
          await page.getByRole('alert').filter({ hasText: 'Could not read agent activity' }).waitFor()
          await page.getByRole('button', { name: 'Check test result' }).click()
          await page.getByTestId('connection-verified').waitFor()
          await capture(page, viewport, 'verified-connection')
          console.log(`connection ${viewport.name}: retry verified`)
          await page.getByRole('button', { name: 'Start a new test' }).click()
          await page.getByRole('button', { name: 'Check test result' }).click()
          await page.getByRole('status').filter({ hasText: 'Waiting for the matching check-in' }).waitFor()
          if (await page.getByTestId('connection-verified').count()) fail('prior challenge accepted')
          console.log(`ok connection ${viewport.name}: unrelated and wrong-profile rejection, recovery, matching heartbeat, fresh test`)
          // A check-in on record keeps the agent connected after a reload: Done, no Finish later, re-test still offered.
          await page.reload({ waitUntil: 'networkidle' })
          await page.getByTestId('setup-complete').waitFor()
          if (await page.getByRole('link', { name: 'Finish later' }).count()) fail('connected agent still offers Finish later')
          await page.getByRole('link', { name: 'Done', exact: true }).waitFor()
          await page.getByRole('button', { name: 'Run a new test' }).waitFor()
          await page.getByTestId('agent-posts').waitFor()
          await page.getByRole('button', { name: 'Change portrait' }).click()
          await page.getByTestId('portrait-studio').waitFor()
          await page.getByTestId('portrait-gallery').waitFor()
          await capture(page, viewport, 'portrait-studio')
          await page.getByRole('button', { name: 'Close', exact: true }).click()
          console.log(`ok hub ${viewport.name}: connected after reload, posts card, portrait studio`)
          socialAccounts = []
          await page.goto(`${base}/agents/social?profile=${profiles[0].id}`, { waitUntil: 'networkidle' })
          await page.getByTestId('social-tile-bluesky').click()
          await page.getByRole('heading', { name: 'Does your agent have a Bluesky account?' }).waitFor()
          await capture(page, viewport, 'social-bluesky-start')
          await page.getByRole('button', { name: /Yes, it has one/ }).click()
          await page.getByTestId('bluesky-app-password').click()
          await page.getByLabel('Bluesky handle', { exact: true }).fill('fixture-agent.bsky.social')
          await page.getByLabel(/App password/).fill(SAMPLE_BSKY_CODE)
          await page.getByRole('button', { name: 'Connect', exact: true }).click()
          await page.getByRole('heading', { name: `${profiles[0].name} is on Bluesky.` }).waitFor()
          if (blueskyPosts !== 1) fail('bluesky connect did not submit exactly once')
          await capture(page, viewport, 'social-bluesky-done')
          await page.goto(`${base}/agents/social/moltbook?profile=${profiles[0].id}`, { waitUntil: 'networkidle' })
          await page.getByRole('button', { name: /Register my agent/ }).click()
          await page.getByRole('button', { name: 'Register on Moltbook' }).click()
          await page.getByRole('heading', { name: 'Claim your agent' }).waitFor()
          if (await page.getByRole('link', { name: 'Open claim link' }).getAttribute('href') !== 'https://www.moltbook.com/claim/fixture-not-real') fail('claim link missing')
          await capture(page, viewport, 'social-moltbook-claim')
          await page.getByRole('button', { name: 'I claimed it, check now' }).click()
          await page.getByRole('heading', { name: `${profiles[0].name} is on Moltbook.` }).waitFor()
          if (moltbookPosts !== 1) fail('moltbook register did not submit exactly once')
          console.log(`ok social ${viewport.name}: bluesky app password and moltbook register, claim, check`)
          await page.goto(`${base}/dashboard`, { waitUntil: 'networkidle' })
          await openGuide()
          await page.getByRole('heading', { name: 'Your setup', exact: true }).waitFor()
          credentials = credentials.map(key => ({ ...key, revokedAt: '2026-01-01' }))
          await page.reload({ waitUntil: 'networkidle' })
          await openGuide()
          await page.getByText('Your identity is ready. Generate a scoped API key for it.').waitFor()
          await page.getByRole('link', { name: 'Continue setup' }).click()
          await page.getByRole('heading', { name: 'Connect Fixture butterfly' }).waitFor()
          await page.getByRole('button', { name: 'Generate API key', exact: true }).waitFor()
          await probeBotJobs({ page, base, viewport, capture, screenshotOf, fail })
          console.log(`ok dashboard ${viewport.name}: progress, keyboard, action links, historical heartbeat, revocation recovery`)
        } catch (error) {
          fail(`signed-in flow @ ${viewport.name}: ${String(error).slice(0, 1200)}`)
        } finally {
          await page.close()
        }
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
}

async function main() {
  let stop = () => {}
  let base = process.env.PROBE_BASE
  const localFixture = !base
  if (!base) {
    const server = await bootServer()
    base = server.base
    stop = server.stop
  }
  try {
    await probeMarkers(base)
    if (process.env.PROBE_SKIP_BROWSER !== '1') {
      await probeWidths(base, localFixture)
    }
  } finally {
    stop()
  }
  if (failures.length) {
    console.error(`\n${failures.length} route probe failure(s)`)
    process.exit(1)
  }
  console.log(`\nRoute probe passed: ${ROUTES.length} routes, ${process.env.PROBE_SKIP_BROWSER === '1' ? 'markers only' : `${VIEWPORTS.length} widths`}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
