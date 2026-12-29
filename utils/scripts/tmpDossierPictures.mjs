import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
const { order, d } = JSON.parse(readFileSync(new URL('./tmpDossierPictures.json', import.meta.url), 'utf8'))
const up = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  const answer = (data) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ success: true, data })) }
  if (path === '/api/auth/first-party/password') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ success: true, user: { id: 1, username: 'silas' }, delegationToken: 'x' })) }
  if (path === '/api/creative-profiles/catalog') return answer({ items: order.map((id) => d[id].card), nextCursor: null })
  if (path === '/api/creative-profiles') return answer({ joined: [{ id: 78, characterId: 333, name: d[333].card.name }], skipped: [] })
  const one = d[path.split('/').at(-1)]
  if (one) return answer(one)
  res.statusCode = 404; res.end('{}')
}).listen(0, '127.0.0.1')
await once(up, 'listening')
const base = 'http://127.0.0.1:4311'
const app = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, HOST: '127.0.0.1', PORT: '4311', NODE_ENV: 'production', NUXT_RAINBOW_SESSION_SECRET: 'p'.repeat(48), NUXT_PUBLIC_SITE_URL: base, NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + up.address().port } })
for (let i = 0; i < 100 && !(await fetch(base + '/api/health').catch(() => null))?.ok; i++) await wait(150)
const browser = await chromium.launch()
for (const [kind, width, height] of [['phone', 390, 844], ['tablet', 820, 1180], ['computer', 1440, 900]]) {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: kind === 'phone' ? 2 : 1 })).newPage()
  const shot = async (name, fullPage = false) => { await page.waitForLoadState('networkidle').catch(() => {}); await wait(400); const jpg = await page.screenshot({ type: 'jpeg', quality: 78, fullPage }); if (kind !== 'tablet' || name === 'story') console.log(`\nPICTURE ${kind}-${name}\n${jpg.toString('base64').replace(/.{1,4000}/g, 'B64 $&\n')}`) }
  await page.goto(base + '/login?returnTo=%2Fcharacters%2Fnew%3Fstart%3Dkind-robots')
  await page.getByRole('textbox', { name: 'Username' }).fill('silas')
  await page.getByLabel('Password').fill('fixture')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByRole('heading', { name: 'Trail Mix' }).waitFor()
  await page.getByRole('checkbox', { name: 'Select Trail Mix' }).check()
  await shot('gallery')
  await page.getByRole('link', { name: 'The Keeper of the Net' }).click()
  await page.getByRole('heading', { name: /^Add The Keeper/ }).waitFor()
  await shot('story')
  await shot('story-full', true)
  await page.getByRole('tab', { name: /Beliefs/ }).click()
  await shot('beliefs', true)
  await page.getByRole('tab', { name: /Crafts/ }).click()
  await shot('crafts', true)
  await page.getByRole('button', { name: /Yes, add/ }).click()
  await page.getByRole('heading', { name: /is on Rainbow now/ }).waitFor()
  await shot('added')
  await page.goto(base + '/characters/new?start=kind-robots&character=4252')
  await page.getByRole('heading', { name: 'Add Sela to Rainbow?' }).waitFor()
  await shot('no-portrait')
}
await browser.close(); app.kill(); up.close()
