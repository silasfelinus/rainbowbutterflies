import { createHmac } from 'node:crypto'
import { signCookiePayload, verifyCookiePayload } from '../../utils/authSessionContract'

const MAX_AGE = 24 * 60 * 60 * 1000
const AUDIENCE = 'rainbow-club-pitch-view'
const signingKey = (secret: string) => createHmac('sha256', secret).update(AUDIENCE + ':v1').digest('base64url')
type Ticket = { v: 1; aud: typeof AUDIENCE; exp: number }

export function issueClubView(state: unknown, secret: string, now = Date.now()): string | null {
  if (secret.length < 32 || (state !== 'invited' && state !== 'joined')) return null
  return signCookiePayload({ v: 1, aud: AUDIENCE, exp: now + MAX_AGE }, signingKey(secret))
}

export function checkClubView(token: unknown, secret: string, now = Date.now()): boolean {
  if (secret.length < 32 || typeof token !== 'string' || token.length > 512) return false
  const view = verifyCookiePayload<Ticket>(token, signingKey(secret))
  return !!view && view.v === 1 && view.aud === AUDIENCE &&
    Number.isSafeInteger(view.exp) && view.exp > now && view.exp - now <= MAX_AGE
}
