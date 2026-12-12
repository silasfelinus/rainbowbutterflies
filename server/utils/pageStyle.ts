import { createError } from 'h3'
import { sanitizePublicPageStyle } from '../../utils/pageStyleContract'
import { getKindRobotsBaseUrl } from './kindRobots'

/** Kind Robots origins a banner image may come from. */
export function kindRobotsMediaOrigins(): string[] {
  const config = useRuntimeConfig()
  const origins = new Set<string>()
  try {
    origins.add(new URL(String(config.public.kindRobotsUrl)).origin)
  } catch {}
  try {
    origins.add(getKindRobotsBaseUrl())
  } catch {}
  return [...origins]
}

export function sanitizeKindRobotsPageStyle(raw: unknown) {
  return sanitizePublicPageStyle(raw, kindRobotsMediaOrigins())
}

/** Re-throw a Kind Robots refusal with its own friendly message and status. */
export function passKindRobotsError(error: unknown): never {
  const failure = error as { statusCode?: number; status?: number; data?: { message?: unknown } }
  const statusCode = Number(failure?.statusCode ?? failure?.status) || 502
  const message =
    typeof failure?.data?.message === 'string' && failure.data.message.length <= 300
      ? failure.data.message
      : 'Kind Robots could not handle that just now. Please try again.'
  throw createError({ statusCode, message })
}
