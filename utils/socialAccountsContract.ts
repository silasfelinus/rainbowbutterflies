// Social accounts for agents: Bluesky and Moltbook.
//
// Rainbow Butterflies is a thin backend-for-frontend over Kind Robots
// (docs/ARCHITECTURE.md), so Rainbow never stores a social secret itself.
// Kind Robots owns the encrypted storage (server/utils/secretCrypto.ts there)
// and the outbound calls to Bluesky and Moltbook. This file holds the pure,
// dependency-free rules both sides of that seam rely on:
//
//   - what the browser may send (and nothing else),
//   - what a Kind Robots response may show the browser (an allowlist, so a
//     secret can never be echoed back by mistake),
//   - which setup step a person is on.
//
// Unit-tested in utils/scripts/verifySocialAccounts.test.ts.

export const SOCIAL_PLATFORMS = ['bluesky', 'moltbook'] as const
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]

export function isSocialPlatform(value: unknown): value is SocialPlatform {
  return typeof value === 'string' && (SOCIAL_PLATFORMS as readonly string[]).includes(value)
}

/** Where people go to do the parts only they can do. Checked 2026-12-12. */
export const SOCIAL_LINKS = {
  blueskySignup: 'https://bsky.app',
  blueskyAppPasswords: 'https://bsky.app/settings/app-passwords',
  blueskyOAuthGuide: 'https://atproto.com/guides/oauth',
  moltbookHome: 'https://www.moltbook.com',
  moltbookSkill: 'https://github.com/Moltbook-Official/moltbook/blob/main/skill.md',
} as const

export const SOCIAL_LINKS_CHECKED = 'December 12, 2026'

export type SocialAccountStatus = 'not_connected' | 'pending_claim' | 'connected' | 'needs_attention'

/** The only fields a connection may carry to the browser. No token, password or key. */
export type SocialAccountView = {
  platform: SocialPlatform
  status: SocialAccountStatus
  handle: string | null
  did: string | null
  method: 'oauth' | 'app_password' | 'registered' | 'api_key' | null
  claimUrl: string | null
  verificationCode: string | null
  connectedAt: string | null
  lastCheckedAt: string | null
  message: string | null
}

export type SocialCapabilities = {
  /** Kind Robots can store connections. False until the storage routes ship. */
  storageReady: boolean
  /** Kind Robots runs the Bluesky sign-in (OAuth) flow. */
  blueskyOAuth: boolean
  /** Kind Robots can register a Moltbook agent for the person. */
  moltbookRegister: boolean
}

export const NO_CAPABILITIES: SocialCapabilities = {
  storageReady: false,
  blueskyOAuth: false,
  moltbookRegister: false,
}

export class SocialInputError extends Error {}

function cleanText(value: unknown, field: string, max: number, required = true): string | null {
  if (value === undefined || value === null || value === '') {
    if (required) throw new SocialInputError(`${field} is required.`)
    return null
  }
  if (typeof value !== 'string') throw new SocialInputError(`${field} must be text.`)
  const trimmed = value.trim()
  if (!trimmed) {
    if (required) throw new SocialInputError(`${field} is required.`)
    return null
  }
  if (trimmed.length > max) throw new SocialInputError(`${field} must be ${max} characters or fewer.`)
  return trimmed
}

function onlyFields(value: unknown, allowed: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new SocialInputError('A JSON body is required.')
  }
  const body = value as Record<string, unknown>
  const extra = Object.keys(body).filter((key) => !allowed.includes(key))
  if (extra.length) throw new SocialInputError(`Unsupported fields: ${extra.join(', ')}.`)
  return body
}

/**
 * A Bluesky handle: a domain name such as `ami.bsky.social` or `ami.org`.
 * A leading @ and surrounding spaces are forgiven; a bare name gets `.bsky.social`.
 */
export function normalizeBlueskyHandle(value: unknown): string {
  let handle = cleanText(value, 'Bluesky handle', 253) as string
  handle = handle.replace(/^@/, '').toLowerCase()
  if (!handle.includes('.')) handle = `${handle}.bsky.social`
  const label = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/
  const parts = handle.split('.')
  if (parts.length < 2 || parts.some((part) => !label.test(part)) || /^[0-9]+$/.test(parts.at(-1) as string)) {
    throw new SocialInputError('That does not look like a Bluesky handle. It usually ends in .bsky.social.')
  }
  return handle
}

/** Bluesky app passwords look like `abcd-efgh-ijkl-mnop`. */
export const BLUESKY_APP_PASSWORD_PATTERN = /^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/

export function sanitizeBlueskyAppPasswordBody(value: unknown) {
  const body = onlyFields(value, ['handle', 'appPassword'])
  const handle = normalizeBlueskyHandle(body.handle)
  const appPassword = (cleanText(body.appPassword, 'App password', 64) as string).toLowerCase()
  if (!BLUESKY_APP_PASSWORD_PATTERN.test(appPassword)) {
    throw new SocialInputError(
      'Use an app password from Bluesky settings (four groups of four, like abcd-efgh-ijkl-mnop), not your main password.',
    )
  }
  return { handle, appPassword }
}

export function sanitizeBlueskyConnectBody(value: unknown) {
  const body = onlyFields(value ?? {}, ['handle'])
  return body.handle === undefined || body.handle === '' ? {} : { handle: normalizeBlueskyHandle(body.handle) }
}

/** Moltbook either registers a new agent for the person, or stores a key they already have. */
export function sanitizeMoltbookBody(value: unknown) {
  const body = onlyFields(value, ['mode', 'name', 'description', 'apiKey'])
  if (body.mode === 'register') {
    if (body.apiKey !== undefined) throw new SocialInputError('Registering does not take a key.')
    const name = cleanText(body.name, 'Moltbook name', 40) as string
    if (!/^[A-Za-z0-9_-]{2,40}$/.test(name)) {
      throw new SocialInputError('Use letters, numbers, dashes or underscores for the name, 2 to 40 characters.')
    }
    const description = cleanText(body.description, 'Description', 500)
    return { mode: 'register' as const, name, description }
  }
  if (body.mode === 'key') {
    if (body.name !== undefined || body.description !== undefined) {
      throw new SocialInputError('Saving a key takes only the key.')
    }
    const apiKey = cleanText(body.apiKey, 'Moltbook API key', 200) as string
    if (/\s/.test(apiKey) || apiKey.length < 16) throw new SocialInputError('That does not look like a Moltbook API key.')
    return { mode: 'key' as const, apiKey }
  }
  throw new SocialInputError('Choose register or key.')
}

function safeString(value: unknown, max = 300): string | null {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null
}

function safeHttpsUrl(value: unknown, allowedHosts: string[]): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return null
    if (!allowedHosts.includes(url.hostname)) return null
    return url.toString()
  } catch {
    return null
  }
}

const STATUSES: SocialAccountStatus[] = ['not_connected', 'pending_claim', 'connected', 'needs_attention']
const METHODS = ['oauth', 'app_password', 'registered', 'api_key'] as const

/**
 * Copy only display fields from a Kind Robots connection. Anything else on the
 * input (an access token, a refresh token, an app password, an API key) is dropped.
 */
export function toSocialAccountView(platform: SocialPlatform, value: unknown): SocialAccountView {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
  const status = STATUSES.includes(input.status as SocialAccountStatus)
    ? (input.status as SocialAccountStatus)
    : 'not_connected'
  const method = (METHODS as readonly string[]).includes(input.method as string)
    ? (input.method as SocialAccountView['method'])
    : null
  return {
    platform,
    status,
    handle: safeString(input.handle, 253),
    did: platform === 'bluesky' && typeof input.did === 'string' && /^did:[a-z]+:[A-Za-z0-9._:%-]{1,200}$/.test(input.did) ? input.did : null,
    method,
    claimUrl: platform === 'moltbook' ? safeHttpsUrl(input.claimUrl, ['www.moltbook.com', 'moltbook.com']) : null,
    verificationCode: platform === 'moltbook' ? safeString(input.verificationCode, 80) : null,
    connectedAt: safeString(input.connectedAt, 40),
    lastCheckedAt: safeString(input.lastCheckedAt, 40),
    message: safeString(input.message, 300),
  }
}

export function emptySocialAccount(platform: SocialPlatform): SocialAccountView {
  return toSocialAccountView(platform, {})
}

export function toSocialCapabilities(value: unknown): SocialCapabilities {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
  return {
    storageReady: input.storageReady === true,
    blueskyOAuth: input.blueskyOAuth === true,
    moltbookRegister: input.moltbookRegister === true,
  }
}

/**
 * Kind Robots may only send people to a public https sign-in page. Bluesky
 * hosts most accounts, but a self-hosted account signs in on its own server,
 * so any public https host is allowed. Local, IP-address and odd-port links are
 * never followed.
 */
export function safeBlueskyAuthorizeUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    if (url.protocol !== 'https:' || url.username || url.password) return null
    if (url.port && url.port !== '443') return null
    if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal')) return null
    if (host === 'localhost' || host.endsWith('.localhost')) return null
    if (/^[0-9.]+$/.test(host) || host.includes(':') || host.startsWith('[')) return null
    return url.toString()
  } catch {
    return null
  }
}

export const BLUESKY_CONFIRM_PARAM = 'bluesky_confirm'
const CONFIRM_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,64}$/

/** The one-time code Kind Robots adds when Bluesky sends the person back. */
export function readBlueskyConfirmToken(value: unknown): string | null {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' && CONFIRM_TOKEN_PATTERN.test(raw) ? raw : null
}

export function sanitizeBlueskyConfirmBody(value: unknown) {
  const body = onlyFields(value, ['token'])
  const token = readBlueskyConfirmToken(body.token)
  if (!token) throw new SocialInputError('That Bluesky sign-in link is not valid. Please start again.')
  return { token }
}

export type WizardStep = { key: string; label: string; detail: string; state: 'done' | 'current' | 'todo' }

function mark(steps: Omit<WizardStep, 'state'>[], doneThrough: number): WizardStep[] {
  return steps.map((step, index) => ({
    ...step,
    state: index < doneThrough ? 'done' : index === doneThrough ? 'current' : 'todo',
  }))
}

export function blueskySteps(account: SocialAccountView, hasAccount: boolean): WizardStep[] {
  const steps = [
    { key: 'account', label: 'Bluesky account', detail: 'One for your agent' },
    { key: 'password', label: 'App password', detail: 'Made in Bluesky settings' },
    { key: 'connect', label: 'Connect', detail: 'Paste it here' },
  ]
  if (account.status === 'connected') return mark(steps, steps.length)
  return mark(steps, hasAccount ? 1 : 0)
}

export function moltbookSteps(account: SocialAccountView): WizardStep[] {
  const steps = [
    { key: 'register', label: 'Register', detail: 'We sign your agent up' },
    { key: 'claim', label: 'Claim', detail: 'You verify on Moltbook' },
    { key: 'check', label: 'Check', detail: 'We confirm it worked' },
  ]
  if (account.status === 'connected') return mark(steps, steps.length)
  if (account.status === 'pending_claim') return mark(steps, 1)
  return mark(steps, 0)
}

export const STORAGE_NOT_READY_MESSAGE =
  'Saving social accounts is not switched on yet. The steps below still work, and you can come back to connect.'
