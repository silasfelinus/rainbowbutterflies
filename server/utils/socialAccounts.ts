import { createError, getRouterParam, setHeader, type H3Event } from 'h3'
import { kindRobotsAs } from './kindRobots'
import { requireRainbowBff } from './rainbowBff'
import {
  NO_CAPABILITIES,
  SOCIAL_PLATFORMS,
  STORAGE_NOT_READY_MESSAGE,
  SocialInputError,
  toSocialAccountView,
  toSocialCapabilities,
  type SocialPlatform,
} from '../../utils/socialAccountsContract'

// Rainbow never keeps a social secret. Each route below checks the session,
// cleans the body against utils/socialAccountsContract.ts, forwards it to Kind
// Robots (which encrypts and stores it), and returns only allowlisted display
// fields. Request bodies and Kind Robots responses are never logged.

export function startSocialRoute(event: H3Event) {
  setHeader(event, 'Cache-Control', 'no-store')
  const { delegationToken } = requireRainbowBff(event)
  const profileId = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(profileId) || profileId <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid agent profile id.' })
  }
  return { delegationToken, profileId }
}

export function cleanSocialInput<T>(clean: () => T): T {
  try {
    return clean()
  } catch (error) {
    if (error instanceof SocialInputError) {
      throw createError({ statusCode: 400, message: error.message })
    }
    throw error
  }
}

type KindRobotsFailure = { statusCode?: number; status?: number; data?: { message?: unknown; code?: unknown } }

function failureOf(error: unknown) {
  const failure = (error && typeof error === 'object' ? error : {}) as KindRobotsFailure
  const status = failure.statusCode ?? failure.status ?? 502
  const message = typeof failure.data?.message === 'string' ? failure.data.message.slice(0, 300) : null
  const code = typeof failure.data?.code === 'string' ? failure.data.code.slice(0, 60) : null
  return { status, message, code }
}

/** A 404 with no code from Kind Robots means its social-account routes have not shipped yet. */
function storageMissing(status: number, code: string | null) {
  return status === 404 && !code
}

export async function callSocialAccounts(input: {
  delegationToken: string
  profileId: number
  path?: string
  method?: 'GET' | 'POST' | 'DELETE'
  body?: Record<string, unknown>
}) {
  try {
    const result = await kindRobotsAs<Record<string, unknown>>({
      path: `/api/agent-profiles/${input.profileId}/social-accounts${input.path ?? ''}`,
      token: input.delegationToken,
      method: input.method ?? 'GET',
      ...(input.body ? { body: input.body } : {}),
    })
    return { ok: true as const, result: result ?? {} }
  } catch (error) {
    const failure = failureOf(error)
    if (storageMissing(failure.status, failure.code)) {
      return { ok: false as const, response: { success: false, code: 'storage_not_ready', message: STORAGE_NOT_READY_MESSAGE } }
    }
    throw createError({
      statusCode: failure.status >= 400 && failure.status < 600 ? failure.status : 502,
      message: failure.message ?? 'Kind Robots could not finish that. Please try again.',
      data: failure.code ? { code: failure.code } : undefined,
    })
  }
}

export function accountsResponse(result: Record<string, unknown>) {
  const list = Array.isArray(result.accounts) ? result.accounts : []
  const byPlatform = new Map<SocialPlatform, unknown>()
  for (const entry of list) {
    const platform = entry && typeof entry === 'object' ? (entry as { platform?: unknown }).platform : null
    if (platform === 'bluesky' || platform === 'moltbook') byPlatform.set(platform, entry)
  }
  return {
    success: true,
    capabilities: toSocialCapabilities(result.capabilities),
    accounts: SOCIAL_PLATFORMS.map((platform) => toSocialAccountView(platform, byPlatform.get(platform))),
  }
}

export function notReadyAccountsResponse() {
  return {
    success: true,
    capabilities: NO_CAPABILITIES,
    accounts: SOCIAL_PLATFORMS.map((platform) => toSocialAccountView(platform, {})),
    message: STORAGE_NOT_READY_MESSAGE,
  }
}

export function accountResponse(platform: SocialPlatform, result: Record<string, unknown>) {
  return { success: true, account: toSocialAccountView(platform, result.account) }
}
