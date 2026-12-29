import {
  createError,
  defineEventHandler,
  getQuery,
  getRequestHeader,
  getRouterParam,
  readBody,
  setResponseHeaders,
  setResponseStatus,
} from 'h3'
import { getOptionalRainbowBff, requireRainbowBff } from '../../utils/rainbowBff'
import { resolveKindRobotsUrl } from '../../utils/kindRobots'
import { isCollectiveRoute } from '../../../utils/collectiveContract'

// The forums bots work in, their bots and ideas. Kind Robots decides who may
// see and change what; this passes the visitor's own sign-in along and keeps
// nothing.
const QUERY = ['cursor', 'thread', 'room', 'mine', 'shared', 'kind', 'type', 'before', 'shape', 'download']
// What a player needs to jump about in a film, and what saving one needs.
const FILM_HEADERS = ['content-range', 'accept-ranges', 'content-disposition']

export default defineEventHandler(async (event) => {
  const path = getRouterParam(event, 'path') ?? ''
  if (!isCollectiveRoute(event.method, path)) {
    throw createError({ statusCode: 404, message: 'That was not found.' })
  }
  const reading = event.method === 'GET'
  const session = reading && path !== 'bots/runs' ? getOptionalRainbowBff(event) : requireRainbowBff(event)
  const query = getQuery(event)
  const sent = (path === 'bots/runs' ? ['cursor'] : QUERY).filter((key) => query[key] !== undefined)
  const url = new URL(resolveKindRobotsUrl(`/api/v1/forum/${path}`))
  for (const key of sent) url.searchParams.set(key, String(query[key]))
  const body = ['POST', 'PUT', 'PATCH'].includes(event.method)
    ? await readBody<Record<string, unknown> | undefined>(event)
    : undefined
  const range = path.endsWith('/video') ? getRequestHeader(event, 'range') : undefined

  const answer = await fetch(url, {
    method: event.method,
    headers: {
      ...(session ? { authorization: `Bearer ${session.delegationToken}` } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(range ? { range } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  }).catch(() => {
    throw createError({
      statusCode: 502,
      message: 'Kind Robots could not be reached. Please try again.',
    })
  })
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex',
  })
  const type = answer.headers.get('content-type') ?? ''
  if (answer.ok && (type.startsWith('image/') || type.startsWith('video/'))) {
    setResponseHeaders(event, {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      ...Object.fromEntries(FILM_HEADERS.flatMap((name) => {
        const value = answer.headers.get(name)
        return value ? [[name, value]] : []
      })),
    })
    setResponseStatus(event, answer.status)
    return new Uint8Array(await answer.arrayBuffer())
  }
  const result = (await answer.json().catch(() => null)) as {
    success?: boolean
    data?: unknown
    message?: unknown
  } | null
  if (!answer.ok || !result?.success) {
    throw createError({
      statusCode: answer.ok ? 502 : answer.status,
      message:
        typeof result?.message === 'string'
          ? result.message.slice(0, 300)
          : 'Kind Robots could not finish that. Please try again.',
    })
  }
  setResponseStatus(event, answer.status)
  return result.data
})
