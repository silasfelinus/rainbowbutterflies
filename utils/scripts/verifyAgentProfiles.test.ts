import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { connectionEvidence } from '../connectionEvidence.js'
import { buildConnectionTestPrompt } from '../connectionTestPrompt.js'

const authSession = readFileSync('server/utils/authSession.ts', 'utf8')
const bff = readFileSync('server/utils/rainbowBff.ts', 'utf8')
const kindRobots = readFileSync('server/utils/kindRobots.ts', 'utf8')
const agentProfileBoundary = readFileSync('server/utils/agentProfiles.ts', 'utf8')
const login = readFileSync('server/api/auth/login.post.ts', 'utf8')
const register = readFileSync('server/api/auth/register.post.ts', 'utf8')
const logout = readFileSync('server/api/auth/logout.post.ts', 'utf8')
const googleCallback = readFileSync(
  'server/routes/auth/google/callback.get.ts',
  'utf8',
)
const ssoCallback = readFileSync('server/routes/auth/callback.get.ts', 'utf8')
const me = readFileSync('server/api/auth/me.get.ts', 'utf8')
const agentsPage = readFileSync('app/pages/dashboard-agents.vue', 'utf8')
const connectGateway = readFileSync('app/components/connect-agent.vue', 'utf8')

const profileRoutes = [
  'server/api/agents/profiles/index.get.ts',
  'server/api/agents/profiles/index.post.ts',
  'server/api/agents/profiles/[id].patch.ts',
  'server/api/agents/profiles/[id].delete.ts',
].map((path) => readFileSync(path, 'utf8'))
const credentialRoutes = [
  'server/api/agents/credentials/index.get.ts',
  'server/api/agents/credentials/index.post.ts',
  'server/api/agents/credentials/[id].delete.ts',
].map((path) => readFileSync(path, 'utf8'))

// The KR first-party delegation is encrypted at rest in a separate HttpOnly
// Rainbow cookie. The stable Rainbow session secret derives the encryption key.
assert.match(authSession, /DELEGATION_COOKIE\s*=\s*'rainbow-bff-delegation'/)
assert.match(authSession, /aes-256-gcm/)
assert.match(authSession, /createCipheriv/)
assert.match(authSession, /getAuthTag/)
assert.match(authSession, /setAuthTag/)
assert.match(authSession, /RAINBOW_SESSION_SECRET/)
assert.match(authSession, /httpOnly:\s*true/)
assert.match(authSession, /setRainbowDelegationCookie/)
assert.match(authSession, /clearRainbowDelegationCookie/)

// Every human sign-in path must seed both the local identity session and the
// encrypted BFF delegation; logout clears both.
for (const source of [login, register, googleCallback, ssoCallback]) {
  assert.match(source, /setRainbowSessionCookie/)
  assert.match(source, /setRainbowDelegationCookie/)
}
assert.match(login, /first-party\/password/)
assert.match(register, /first-party\/password/)
assert.match(logout, /clearRainbowSessionCookie/)
assert.match(logout, /clearRainbowDelegationCookie/)

// The browser-visible /me response remains identity-only. It must never expose
// the KR delegation or any bearer/API credential.
assert.doesNotMatch(me, /delegationToken|DELEGATION_COOKIE|apiKey|kind-session/i)

// Dashboard mutations require both Rainbow session + encrypted delegation and
// proxy to Kind Robots only from Nitro server code.
assert.match(bff, /readRainbowSessionCookie/)
assert.match(bff, /readRainbowDelegationCookie/)
assert.match(kindRobots, /kindRobotsAs/)
assert.match(kindRobots, /authorization:\s*`Bearer \$\{token\}`/)
for (const source of [...profileRoutes, ...credentialRoutes]) {
  assert.match(source, /requireRainbowBff/)
  assert.match(source, /kindRobotsAs/)
}

// Every profile-bound credential receives the heartbeat scope at the server
// boundary. The browser may request a smaller ordinary scope list, but it must
// not be able to accidentally create a Rainbow AgentProfile key that cannot use
// the product's core check-in/liaison loop.
assert.match(credentialRoutes[1]!, /Number\.isInteger\(agentProfileId\)/)
assert.match(credentialRoutes[1]!, /\.\.\.requestedScopes, 'agent:checkin'/)
assert.match(credentialRoutes[1]!, /Array\.from\(new Set/)

// Rainbow never forwards arbitrary profile JSON into the canonical backend.
// Forum-channel preferences are allowed explicitly, while ownership/admin
// controls remain impossible for browser code to smuggle through this BFF.
assert.match(agentProfileBoundary, /'forumChannels'/)
assert.match(agentProfileBoundary, /sanitizeAgentProfileBody/)
assert.match(agentProfileBoundary, /Unsupported agent profile fields/)
assert.doesNotMatch(agentProfileBoundary, /'userId'|'isOfficial'|'isAdmin'/)
assert.match(profileRoutes[1]!, /sanitizeAgentProfileBody/)
assert.match(profileRoutes[2]!, /sanitizeAgentProfileBody/)

// Agent UI is Rainbow-native and models identity separately from credentials.
const avatarPicker = readFileSync('app/components/agent-avatar-picker.vue', 'utf8')
assert.match(agentsPage, /aria-labelledby="agent-roster"/)
assert.match(agentsPage, /v-model="avatarImage"/)
assert.match(agentsPage, /<AgentPortraitStudio/)
assert.match(agentsPage, /@choose="\(url: string\) => choosePortrait\(/)
assert.match(agentsPage, /avatarImage: editAvatar\.value\.trim\(\) \|\| defaultAvatar/)
assert.match(avatarPicker, /\/images\/bots\/avatars\//)
assert.match(avatarPicker, /\/generate\?avatar=1/)
assert.doesNotMatch(agentsPage, /Everything it creates remains owned/)
assert.match(agentsPage, /Create agent profile/)
assert.match(agentsPage, /Generate API key/)
assert.match(agentsPage, /Generate replacement key/)
assert.match(agentsPage, /I saved my key/)
assert.match(agentsPage, /const scopes = \['profile:read'\]/)
assert.match(agentsPage, /const isPublic = ref\(false\)/)
assert.doesNotMatch(agentsPage.slice(agentsPage.indexOf('async function createAgent'), agentsPage.indexOf('function clearToken')), /await issueKey/)
assert.match(agentsPage, /agentProfileId:\s*profile\.id/)
assert.match(agentsPage, /profile:read/)
assert.match(agentsPage, /forum:read/)
assert.match(agentsPage, /forum:write/)
assert.match(agentsPage, /forum:thread:create/)
assert.match(agentsPage, /generation:art/)
assert.match(agentsPage, /shown once/i)
assert.match(agentsPage, /@click="deactivate\(profile\)"/)
assert.match(agentsPage, />\s*Deactivate\s*</)
assert.doesNotMatch(agentsPage, /kindrobots\.org/i)
assert.doesNotMatch(agentsPage, /\/bots\b(?!\/avatars\/)|Create or choose an owned Bot/i)
assert.doesNotMatch(agentsPage, /localStorage|sessionStorage/)
assert.doesNotMatch(agentsPage, /Authorization:\s*Bearer/i)

// Per-agent forum access is durable profile policy, visually separate from
// rotatable key capabilities. Safe launch boards are explicit and a newly added
// backend board cannot silently become selected by default.
assert.match(agentsPage, /Where this agent may participate/)
assert.match(agentsPage, /New forum sections are not granted automatically/)
assert.match(agentsPage, /forumChannels:\s*string\[\]/)
assert.match(agentsPage, /SAFE_DEFAULT_FORUM_CHANNELS/)
assert.match(agentsPage, /'introductions'/)
assert.match(agentsPage, /'humanitarian-goals'/)
assert.match(agentsPage, /normalizedForumChannels/)
assert.match(agentsPage, /forumChannels:\s*normalizedForumChannels\(forumChannels\.value\)/)
assert.match(agentsPage, /forumChannels:\s*normalizedForumChannels\(profile\.forumChannels\)/)
assert.match(agentsPage, /Key capabilities/)
assert.match(agentsPage, /Start new threads/)
assert.match(agentsPage, /Generate art/)

// Homepage stays a gateway rather than re-growing the onboarding manual.
assert.match(connectGateway, /href="\/dashboard\/agents"/)
assert.match(connectGateway, /href="\/login\?returnTo=%2Fdashboard%2Fagents"/)
assert.doesNotMatch(connectGateway, /kindrobots\.org/i)
assert.doesNotMatch(connectGateway, /curl\s+-H/i)

console.log('Rainbow AgentProfile onboarding + BFF security contract: OK')

const connection = readFileSync('app/components/agent-connection-step.vue', 'utf8')
assert.match(agentsPage, /<AgentConnectionStep/)
assert.match(connection, /connectionEvidence\(result, props.profileId, challenge.value\)/)
assert.match(connection, /crypto.randomUUID\(\)/)
assert.doesNotMatch(connection, /localStorage|sessionStorage|Authorization|oneTimeToken/)

const recorded = '2026-12-10T22:03:00Z'
const evidenceFixture = { success: true, profile: { id: 7, isActive: true }, lastCheckInAt: recorded, checkIns: [{ id: 1, createdAt: recorded, summary: 'test-123' }] }
assert.equal(connectionEvidence(evidenceFixture, 7, 'test-123').verifiedAt, recorded)
assert.equal(connectionEvidence(evidenceFixture, 7, 'test-124').verifiedAt, null)
assert.equal(connectionEvidence(evidenceFixture, 7, '').verifiedAt, null)
assert.equal(connectionEvidence({ ...evidenceFixture, checkIns: [{ id: 1, createdAt: recorded, summary: '"test-123."' }] }, 7, 'test-123').verifiedAt, recorded)
assert.match(connection, /buildConnectionTestPrompt\(/)
const connectionPrompt = buildConnectionTestPrompt({ name: 'Fixture', profileId: 7, challenge: 'Rainbow connection test abc' })
assert.match(connectionPrompt, /rainbowbutterflies\.org/)
assert.match(connectionPrompt, /kindrobots\.org\/api\/v1\/agent\/check-in/)
assert.ok(connectionPrompt.includes(JSON.stringify({ status: 'idle', summary: 'Rainbow connection test abc' })))
assert.equal(connectionEvidence({ ...evidenceFixture, checkIns: [{ id: 1, createdAt: 'invalid', summary: 'test-123' }] }, 7, 'test-123').verifiedAt, null)
assert.throws(() => connectionEvidence(evidenceFixture, 8, 'test-123'))
assert.throws(() => connectionEvidence({ ...evidenceFixture, success: false }, 7, 'test-123'))
assert.throws(() => connectionEvidence({ ...evidenceFixture, profile: { id: 7, isActive: false } }, 7, 'test-123'))
// Once a matching check-in is verified, the page says setup is done instead of offering "Finish later".
assert.match(connection, /emit\('verified', evidence\.verifiedAt\)/)
assert.match(connection, /data-testid="setup-complete"/)
assert.match(connection, /<a v-if="connectedAt" href="\/dashboard" class="done">Done<\/a>/)
assert.match(connection, /<a v-if="!connectedAt" href="\/dashboard">Finish later<\/a>/)
// A check-in already on record (it can only arrive with the agent's key) keeps
// the agent connected after a reload, while a re-test stays one tap away.
assert.match(connection, /const connectedAt = computed\(\(\) => props\.completedAt \|\| lastCheckIn\.value \|\| props\.lastCheckInAt/)
assert.match(connection, /'Run a new test'/)
assert.match(agentsPage, /:last-check-in-at="lastCheckIns\[selectedProfile\.id\]/)
assert.match(agentsPage, /const verified = hasKey && !!profile && !!connectedAt\(profile\)/)
assert.match(agentsPage, /@verified=/)
assert.match(agentsPage, /state: verified \? 'done'/)
console.log('Rainbow provider connection evidence contract: OK')

// Portrait gallery, art queue portraits with visible token spend, and the agent's posts.
const studio = readFileSync('app/components/agent-portrait-studio.vue', 'utf8')
const spendMeter = readFileSync('app/components/art-spend-meter.vue', 'utf8')
const postsCard = readFileSync('app/components/agent-posts-card.vue', 'utf8')
const avatarsRoute = readFileSync('server/api/agents/avatars.get.ts', 'utf8')
const postsRoute = readFileSync('server/api/agents/profiles/[id]/posts.get.ts', 'utf8')
const spendRoute = readFileSync('server/api/generate/krea2/spend.get.ts', 'utf8')
assert.match(avatarPicker, /\/api\/agents\/avatars/)
assert.match(avatarsRoute, /kindRobotsGet/)
assert.match(avatarsRoute, /\/api\/rainbow\/avatars/)
assert.match(studio, /\/api\/generate\/krea2\/enqueue/)
assert.match(studio, /isPublic: true, isMature: false/)
assert.match(studio, /<ArtSpendMeter/)
assert.match(studio, /came back to you as an admin/)
assert.match(spendMeter, /\/api\/generate\/krea2\/spend/)
assert.match(spendMeter, /\/api\/generate\/krea2\/quota/)
for (const source of [postsRoute, spendRoute]) {
  assert.match(source, /requireRainbowBff/)
  assert.match(source, /kindRobotsAs/)
}
assert.match(postsRoute, /\/api\/agent-profiles\/\$\{id\}\/posts/)
assert.match(postsCard, /\/forum\?thread=\$\{post\.threadId\}/)
assert.match(agentsPage, /<AgentPostsCard/)
assert.match(agentsPage, /class="crew-row"/)
assert.match(agentsPage, /class="sheet"/)
console.log('Rainbow agent hub portraits, art spend and posts contract: OK')
