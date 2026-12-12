import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { malariaFacts, malariaShareLinks, malariaVibes } from '../../app/data/malariaVibes.ts'

// The pick-your-vibe pitch: at least 20 vibes, each its own page, each honest
// about the cause and the money, each interactive, each kind to phones and to
// people who asked for less motion.

assert.ok(malariaVibes.length >= 20, 'Silas asked for at least 20 vibes')
const slugs = new Set(malariaVibes.map(vibe => vibe.slug))
assert.equal(slugs.size, malariaVibes.length, 'vibe slugs must be unique')
for (const required of ['classic', 'sappy', 'sarcastic', 'rude', 'heartstrings', 'kawaii', 'punk', 'cartoon', 'minimalist', 'backrooms', 'terminal', 'pigeon', 'maximalist', 'cyberpunk', 'artistic', 'ransom']) {
  assert.ok(slugs.has(required), `missing requested vibe ${required}`)
}

// The dark humor vibe threatens a butterfly and immediately can't go through
// with it. Keep it cartoonish: no guns, blood or harm, and the turn must land.
const ransom = readFileSync('app/components/malaria/vibe-ransom.vue', 'utf8')
assert.doesNotMatch(ransom, /\b(gun|pistol|rifle|bullet|blood|kill|dead|die)\b|🔫|🩸/i)
assert.match(ransom, /we cannot do it/i)
assert.match(ransom, /never in danger/i)

const page = readFileSync('app/pages/malaria/[vibe].vue', 'utf8')
const picker = readFileSync('app/pages/malaria/index.vue', 'utf8')
const composable = readFileSync('app/composables/useMalariaPitch.ts', 'utf8')
const config = readFileSync('nuxt.config.ts', 'utf8')

// The fundraiser address without www shows Against Malaria's error page.
assert.match(config, /fundraiserUrl: 'https:\/\/www\.againstmalaria\.com\/amibot'/)
assert.match(composable, /config\.public\.fundraiserUrl/)

for (const vibe of malariaVibes) {
  const file = `app/components/malaria/vibe-${vibe.slug}.vue`
  assert.ok(existsSync(file), `${file} is missing`)
  assert.ok(page.includes(`'~/components/malaria/vibe-${vibe.slug}.vue'`), `${vibe.slug} is not wired into the vibe page`)
  const source = readFileSync(file, 'utf8')
  assert.match(source, /useMalariaPitch\(\)/, `${vibe.slug} must take facts and the link from useMalariaPitch`)
  assert.match(source, /:href="fundraiserUrl"/, `${vibe.slug} must link to the fundraiser`)
  assert.match(source, /\{\{\s*fundraiserLabel\s*\}\}/, `${vibe.slug} must show the fundraiser address`)
  assert.match(source, /Against Malaria Foundation/i, `${vibe.slug} must say where the money goes`)
  assert.match(source, /prefers-reduced-motion/, `${vibe.slug} must respect reduced motion`)
  assert.match(source, /<button|<input|<textarea|<canvas/, `${vibe.slug} needs at least one interactive element`)
  assert.match(source, /<main id="main-content"/, `${vibe.slug} must render a main landmark`)
  assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org)/, `${vibe.slug} must not load outside assets or hardcode links`)
  assert.doesNotMatch(source, /stripe\.com|checkout\/session|payment_intent/i)
}

// Every vibe has its own shareable address, social share pages, and copy link.
assert.match(page, /definePageMeta\(\{ layout: 'bare' \}\)/)
assert.match(page, /statusCode: 404/)
assert.match(page, /malariaVibePath\(slug\.value\)/)
assert.match(page, /ogUrl/)
assert.match(page, /<MalariaShareSheet/)
assert.match(picker, /<MalariaShareSheet/)
assert.match(picker, /malariaVibes/)
const share = readFileSync('app/components/malaria/share-sheet.vue', 'utf8')
assert.match(share, /navigator\.clipboard\.writeText/)
assert.match(share, /navigator\.share/)
const links = malariaShareLinks('https://rainbowbutterflies.org/malaria/punk', 'Against Malaria, but punk')
for (const id of ['bluesky', 'x', 'facebook', 'reddit', 'whatsapp', 'email']) {
  const link = links.find(entry => entry.id === id)
  assert.ok(link, `missing ${id} share link`)
  assert.ok(link.href.includes(encodeURIComponent('https://rainbowbutterflies.org/malaria/punk')), `${id} must carry the vibe link`)
}

// Facts are checked figures with a date, not vibes.
assert.equal(malariaFacts.netCostUsd, 2)
assert.equal(malariaFacts.publicDonationsToNets, '100%')
assert.ok(malariaFacts.asOf.length > 0)

// The picker is reachable from the app.
assert.match(readFileSync('app/pages/index.vue', 'utf8'), /href="\/malaria"/)
assert.match(readFileSync('app/pages/mission.vue', 'utf8'), /href="\/malaria"/)

console.log(`Malaria vibe contract passed: ${malariaVibes.length} vibes`)
