import { createError, defineEventHandler, getRequestHeader, getRequestIP, getRequestURL, getRouterParam, readBody, setHeader, setResponseStatus } from 'h3'
import { boardIdeaUpstream, parseBoardIdeaWrite } from '../../../utils/boardIdeas'
import { readRainbowSessionCookie } from '../../utils/authSession'
import { getOptionalRainbowBff, requireRainbowBff } from '../../utils/rainbowBff'
import { resolveKindRobotsUrl } from '../../utils/kindRobots'

const windows = new Map<string, { until: number; count: number }>()
function takeGuestSlot(ip: string): boolean {
  const now = Date.now()
  for (const [key, slot] of windows) if (slot.until <= now) windows.delete(key)
  const slot = windows.get(ip)
  if (slot) return ++slot.count <= 4
  if (windows.size >= 2048) return false
  windows.set(ip, { until: now + 60_000, count: 1 })
  return true
}

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'X-Robots-Tag', 'noindex')
  const path = boardIdeaUpstream(getRouterParam(event, 'path') ?? '', event.method)
  if (!path) throw createError({ statusCode: 404, message: 'Idea route not found.' })

  const reading = event.method === 'GET'
  let auth = getOptionalRainbowBff(event)
  if (!reading) {
    const origin = getRequestHeader(event, 'origin')
    const local = getRequestURL(event)
    const validOrigin = origin === 'https://rainbowbutterflies.org'
      || (['localhost', '127.0.0.1'].includes(local.hostname) && origin === local.origin)
    if (!validOrigin) throw createError({ statusCode: 403, message: 'Open the board before submitting.' })
    if (Number(getRequestHeader(event, 'content-length') || 0) > 9_000) {
      throw createError({ statusCode: 413, message: 'This idea is too long.' })
    }
    if (getRequestHeader(event, 'content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      throw createError({ statusCode: 415, message: 'JSON is required.' })
    }
    if (event.method !== 'POST' || readRainbowSessionCookie(event)) auth = requireRainbowBff(event)
    if (!auth && !takeGuestSlot(getRequestIP(event) || 'unknown')) {
      throw createError({ statusCode: 429, message: 'Too many guest suggestions. Try again in a minute.' })
    }
  }

  const body = reading ? undefined : parseBoardIdeaWrite(event.method, await readBody<unknown>(event))
  if (!reading && !body) throw createError({ statusCode: 400, message: 'Invalid idea submission or update.' })
  const answer = await fetch(resolveKindRobotsUrl(path), {
    method: event.method,
    headers: {
      accept: 'application/json',
      ...(reading ? {} : { 'content-type': 'application/json' }),
      ...(auth ? { authorization: `Bearer ${auth.delegationToken}` } : {}),
    },
    body: reading ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
    redirect: 'error',
  }).catch(() => null)
  const payload = await answer?.json().catch(() => null)
  if (!answer?.ok || !payload?.success) {
    const status = answer?.status
    const expected = status === 400 || status === 401 || status === 403 || status === 409 || status === 429
    throw createError({
      statusCode: expected ? status : 503,
      message: expected && typeof payload?.message === 'string'
        ? payload.message.slice(0, 240)
        : 'Ideas are not available right now. The forum is still open.',
    })
  }
  setResponseStatus(event, answer.status)
  return payload.data
})
