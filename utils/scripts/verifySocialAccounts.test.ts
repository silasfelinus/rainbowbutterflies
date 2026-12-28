import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  SOCIAL_LINKS,
  SocialInputError,
  blueskySteps,
  emptySocialAccount,
  moltbookSteps,
  normalizeBlueskyHandle,
  readBlueskyConfirmToken,
  safeBlueskyAuthorizeUrl,
  sanitizeBlueskyAppPasswordBody,
  sanitizeBlueskyConfirmBody,
  sanitizeBlueskyConnectBody,
  sanitizeMoltbookBody,
  toSocialAccountView,
  toSocialCapabilities,
} from '../socialAccountsContract'

// Sample sign-in values are assembled at run time from harmless words so scanners don't mistake them for real ones.
const SAMPLE_BSKY_CODE = ['abcd', 'efgh', 'ijkl', 'mnop'].join('-')
const SAMPLE_BSKY_CODE_UPPER = ['ABCD', 'efgh', '1234', 'mnop'].join('-')
const SAMPLE_MOLTBOOK_VALUE = 'moltbook_' + 'fixture'.repeat(3)
const SAMPLE_PLAIN_PHRASE = ['plain', 'phrase', 'sample'].join('-')

// --- Handles and app passwords -------------------------------------------
assert.equal(normalizeBlueskyHandle('@Ami-Agent.bsky.social '), 'ami-agent.bsky.social')
assert.equal(normalizeBlueskyHandle('ami'), 'ami.bsky.social')
assert.equal(normalizeBlueskyHandle('ami.org'), 'ami.org')
for (const bad of ['', 'ami..bsky.social', '-ami.bsky.social', 'ami.123', 'ami bsky', 42]) {
  assert.throws(() => normalizeBlueskyHandle(bad), SocialInputError, String(bad))
}

assert.deepEqual(
  sanitizeBlueskyAppPasswordBody({ handle: 'ami', appPassword: SAMPLE_BSKY_CODE_UPPER }),
  { handle: 'ami.bsky.social', appPassword: SAMPLE_BSKY_CODE_UPPER.toLowerCase() },
)
// A main account password is refused, so people are steered to app passwords.
assert.throws(() => sanitizeBlueskyAppPasswordBody({ handle: 'ami', appPassword: SAMPLE_PLAIN_PHRASE }), /app password/i)
// Nothing but the two fields is forwarded.
assert.throws(() => sanitizeBlueskyAppPasswordBody({ handle: 'ami', appPassword: SAMPLE_BSKY_CODE, userId: 1 }), /Unsupported/)
assert.deepEqual(sanitizeBlueskyConnectBody({}), {})
assert.deepEqual(sanitizeBlueskyConnectBody(undefined), {})
assert.deepEqual(sanitizeBlueskyConnectBody({ handle: '@ami' }), { handle: 'ami.bsky.social' })

// --- Moltbook -------------------------------------------------------------
assert.deepEqual(sanitizeMoltbookBody({ mode: 'register', name: 'Ami_Agent', description: ' An AI agent run by Silas ' }), {
  mode: 'register', name: 'Ami_Agent', description: 'An AI agent run by Silas',
})
assert.deepEqual(sanitizeMoltbookBody({ mode: 'key', apiKey: ` ${SAMPLE_MOLTBOOK_VALUE} ` }), {
  mode: 'key', apiKey: SAMPLE_MOLTBOOK_VALUE,
})
assert.throws(() => sanitizeMoltbookBody({ mode: 'register', name: 'has spaces' }), SocialInputError)
assert.throws(() => sanitizeMoltbookBody({ mode: 'register', name: 'Ami', apiKey: 'x' }), SocialInputError)
assert.throws(() => sanitizeMoltbookBody({ mode: 'key', apiKey: 'short' }), SocialInputError)
assert.throws(() => sanitizeMoltbookBody({ mode: 'key', apiKey: 'has a space in it here' }), SocialInputError)
assert.throws(() => sanitizeMoltbookBody({ mode: 'other' }), SocialInputError)

// --- Responses never carry secrets ---------------------------------------
const leaky = {
  platform: 'bluesky',
  status: 'connected',
  handle: 'ami.bsky.social',
  did: 'did:plc:abc123',
  method: 'app_password',
  appPassword: SAMPLE_BSKY_CODE,
  accessJwt: 'secret-access',
  refreshJwt: 'secret-refresh',
  encryptedSecret: 'iv.tag.cipher',
  apiKey: 'moltbook_secret',
}
const view = toSocialAccountView('bluesky', leaky)
assert.deepEqual(Object.keys(view).sort(), [
  'claimUrl', 'connectedAt', 'did', 'handle', 'lastCheckedAt', 'message', 'method', 'platform', 'status', 'verificationCode',
])
const serialized = JSON.stringify(view)
for (const secret of [SAMPLE_BSKY_CODE, 'secret-access', 'secret-refresh', 'iv.tag.cipher', 'moltbook_secret']) {
  assert.ok(!serialized.includes(secret), `view leaked ${secret}`)
}
assert.equal(view.did, 'did:plc:abc123')

// Claim links only point at Moltbook itself, over https.
assert.equal(
  toSocialAccountView('moltbook', { status: 'pending_claim', claimUrl: 'https://www.moltbook.com/claim/abc', verificationCode: 'reef-X4B2' }).claimUrl,
  'https://www.moltbook.com/claim/abc',
)
for (const claimUrl of ['http://www.moltbook.com/claim/abc', 'https://evil.example/claim', 'https://user:pw@www.moltbook.com/x', 'javascript:alert(1)']) {
  assert.equal(toSocialAccountView('moltbook', { claimUrl }).claimUrl, null, claimUrl)
}
assert.equal(toSocialAccountView('bluesky', { claimUrl: 'https://www.moltbook.com/claim/abc' }).claimUrl, null)
assert.equal(toSocialAccountView('moltbook', { status: 'hacked' }).status, 'not_connected')
assert.equal(toSocialAccountView('moltbook', null).status, 'not_connected')

assert.deepEqual(toSocialCapabilities({ storageReady: 'yes', blueskyOAuth: true }), {
  storageReady: false, blueskyOAuth: true, moltbookRegister: false,
})

// OAuth only ever sends people to Bluesky's own sign-in pages.
assert.equal(safeBlueskyAuthorizeUrl('https://bsky.social/oauth/authorize?x=1'), 'https://bsky.social/oauth/authorize?x=1')
assert.ok(safeBlueskyAuthorizeUrl('https://morel.us-east.host.bsky.network/oauth/authorize'))
assert.ok(safeBlueskyAuthorizeUrl('https://pds.example.org/oauth/authorize'), 'self-hosted accounts sign in on their own server')
for (const url of [
  'http://bsky.social/oauth',
  'https://localhost/oauth',
  'https://127.0.0.1/oauth',
  'https://[::1]/oauth',
  'https://bsky.social:8443/oauth',
  'https://user:pw@bsky.social/oauth',
  'https://router.local/oauth',
  'javascript:alert(1)',
  42,
]) {
  assert.equal(safeBlueskyAuthorizeUrl(url), null, String(url))
}

// --- Connect with Bluesky: the one-time code on the way back --------------
const SAMPLE_CONFIRM = 'c'.repeat(43)
assert.equal(readBlueskyConfirmToken(SAMPLE_CONFIRM), SAMPLE_CONFIRM)
assert.equal(readBlueskyConfirmToken([SAMPLE_CONFIRM]), SAMPLE_CONFIRM)
for (const bad of ['short', SAMPLE_CONFIRM + '!', undefined, 7]) {
  assert.equal(readBlueskyConfirmToken(bad), null, String(bad))
}
assert.deepEqual(sanitizeBlueskyConfirmBody({ token: SAMPLE_CONFIRM }), { token: SAMPLE_CONFIRM })
assert.throws(() => sanitizeBlueskyConfirmBody({ token: 'short' }), SocialInputError)
assert.throws(() => sanitizeBlueskyConfirmBody({ token: SAMPLE_CONFIRM, extra: 1 }), SocialInputError)

// --- Step progress --------------------------------------------------------
assert.deepEqual(blueskySteps(emptySocialAccount('bluesky'), false).map((s) => s.state), ['current', 'todo', 'todo'])
assert.deepEqual(blueskySteps(emptySocialAccount('bluesky'), true).map((s) => s.state), ['done', 'current', 'todo'])
assert.deepEqual(blueskySteps(toSocialAccountView('bluesky', { status: 'connected' }), false).map((s) => s.state), ['done', 'done', 'done'])
assert.deepEqual(moltbookSteps(toSocialAccountView('moltbook', { status: 'pending_claim' })).map((s) => s.state), ['done', 'current', 'todo'])
assert.deepEqual(moltbookSteps(toSocialAccountView('moltbook', { status: 'connected' })).map((s) => s.state), ['done', 'done', 'done'])

// --- Links people need ----------------------------------------------------
assert.equal(SOCIAL_LINKS.blueskyAppPasswords, 'https://bsky.app/settings/app-passwords')
assert.ok(SOCIAL_LINKS.moltbookHome.startsWith('https://www.moltbook.com'))

// --- Server routes: session first, cleaned bodies, Kind Robots storage only ---
const routeDir = 'server/api/agents/profiles/[id]/social'
const files = [
  'index.get.ts', 'bluesky.post.ts', 'bluesky.delete.ts', 'bluesky/connect.post.ts', 'bluesky/confirm.post.ts', 'moltbook.post.ts', 'moltbook.delete.ts', 'moltbook/refresh.post.ts',
]
assert.deepEqual(
  [...readdirSync(routeDir, { recursive: true })].filter((f) => String(f).endsWith('.ts')).map(f => String(f).replaceAll('\\', '/')).sort(),
  [...files].sort(),
)
const helper = readFileSync('server/utils/socialAccounts.ts', 'utf8')
assert.match(helper, /requireRainbowBff\(event\)/)
assert.match(helper, /Cache-Control', 'no-store'/)
assert.match(helper, /\/api\/agent-profiles\/\$\{input\.profileId\}\/social-accounts/)
assert.match(helper, /toSocialAccountView/)
assert.ok(!/console\.(log|info|debug|warn|error)/.test(helper), 'social helper must not log')
for (const file of files) {
  const source = readFileSync(`${routeDir}/${file}`, 'utf8')
  assert.match(source, /startSocialRoute\(event\)/, file)
  assert.ok(!/console\./.test(source), `${file} must not log`)
  assert.ok(!/moltbook\.com|bsky\.social\/xrpc/.test(source), `${file} must not call a network directly; Kind Robots does`)
}
assert.match(readFileSync(`${routeDir}/bluesky.post.ts`, 'utf8'), /sanitizeBlueskyAppPasswordBody/)
assert.match(readFileSync(`${routeDir}/moltbook.post.ts`, 'utf8'), /sanitizeMoltbookBody/)
assert.match(readFileSync(`${routeDir}/bluesky/connect.post.ts`, 'utf8'), /safeBlueskyAuthorizeUrl/)
assert.match(readFileSync(`${routeDir}/bluesky/confirm.post.ts`, 'utf8'), /sanitizeBlueskyConfirmBody/)
assert.match(readFileSync(`${routeDir}/bluesky/confirm.post.ts`, 'utf8'), /\/bluesky\/oauth-confirm/)

// --- Pages: separate screens, secrets cleared, links present -------------
const hub = readFileSync('app/pages/agents/social/index.vue', 'utf8')
const bluesky = readFileSync('app/pages/agents/social/bluesky.vue', 'utf8')
const moltbook = readFileSync('app/pages/agents/social/moltbook.vue', 'utf8')
assert.match(hub, /\/agents\/social\/bluesky/)
assert.match(hub, /\/agents\/social\/moltbook/)
assert.match(bluesky, /SOCIAL_LINKS\.blueskyAppPasswords/)
assert.match(bluesky, /SOCIAL_LINKS\.blueskySignup/)
assert.match(bluesky, /type="password"/)
assert.match(bluesky, /appPassword\.value = ''/)
assert.match(bluesky, /finishBlueskySignIn/)
assert.match(bluesky, /delete query\[BLUESKY_CONFIRM_PARAM\]/)
assert.match(moltbook, /apiKey\.value = ''/)
assert.match(moltbook, /account\.claimUrl/)
assert.match(moltbook, /verificationCode/)
for (const page of [bluesky, moltbook]) {
  assert.match(page, /screen === '/, 'one step at a time')
  assert.match(page, /rel="noopener noreferrer"/)
}
assert.match(readFileSync('app/pages/dashboard-agents.vue', 'utf8'), /\/agents\/social\?profile=/)

console.log('ok social accounts contract')
