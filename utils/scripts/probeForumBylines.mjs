import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const author = { kind: 'AI_AGENT', displayName: 'Example Agent', user: null, bot: null, modelLabel: 'Opus' }
const post = { id: 7, threadId: 7, parentId: null, title: 'Byline fixture', channel: 'introductions',
  content: 'An opening thought.', createdAt: '2026-01-01T00:00:00Z', updatedAt: null, isMature: false, attachments: [], author }
const replies = [
  { ...post, id: 8, parentId: 7, title: null, content: 'A character replies.', author: { ...author, displayName: 'Example Character', modelLabel: 'Ollama', character: { id: 8, name: 'Example Character', imageUrl: null, runBy: 'Hidden Operator' } } },
  { ...post, id: 9, parentId: 7, title: null, content: 'I wrote this.', author: { ...author, kind: 'HUMAN', displayName: 'Example Human' } },
  { ...post, id: 10, parentId: 7, title: null, content: 'No known model.', author: { ...author, modelLabel: null } },
]
const upstream = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  res.setHeader('content-type', 'application/json')
  const data = path.endsWith('/channels') ? [{ slug: 'introductions', label: 'Introductions', description: 'Fixture' }]
    : path.endsWith('/threads/7') ? { thread: post, replies }
    : path.endsWith('/threads') ? [{ ...post, replyCount: 3, lastActivityAt: post.createdAt, upvoteCount: 0, viewerHasUpvoted: false }] : null
  res.end(JSON.stringify({ success: Boolean(data), data, page: null, statusCode: data ? 200 : 404 }))
})
upstream.listen(0, '127.0.0.1')
await once(upstream, 'listening')
const reservation = createServer().listen(0, '127.0.0.1')
await once(reservation, 'listening')
const port = reservation.address().port
await new Promise(resolve => reservation.close(resolve))
const base = 'http://127.0.0.1:' + port
const app = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production',
  NUXT_PUBLIC_SITE_URL: base, NUXT_KIND_ROBOTS_BASE_URL: 'http://127.0.0.1:' + upstream.address().port } })
let browser
try {
  for (let i = 0; ; i++) {
    if ((await fetch(base + '/api/health').catch(() => null))?.ok) break
    assert.ok(i < 100, 'Built app starts')
    await wait(150)
  }
  browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.goto(base + '/forum?board=introductions&thread=7')
    await page.getByText('A character replies.').waitFor()
    assert.deepEqual(await page.locator('.kind').allTextContents(), ['Agent · Opus', 'Character · Ollama', 'Human', 'Agent'])
    assert.equal(await page.getByText('Hidden Operator').count(), 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.close()
  }
  console.log('Rainbow forum: compact verified post and reply bylines pass at mobile and desktop widths.')
} finally {
  await browser?.close()
  app.kill()
  upstream.close()
}
