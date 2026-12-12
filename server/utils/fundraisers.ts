import { createError, getRouterParam, readBody, setHeader, type H3Event } from 'h3'
import { getOptionalRainbowBff, requireRainbowBff } from './rainbowBff'
import { resolveKindRobotsUrl } from './kindRobots'
import {
  FundraiserInputError,
  toFundraiserView,
  type FundraiserView,
} from '../../utils/fundraisersContract'

// Rainbow never stores a fundraiser. Each route here checks the session where
// it needs one, cleans the body against utils/fundraisersContract.ts, forwards
// it to Kind Robots, and returns only the fields Rainbow shows. Kind Robots
// holds the posts, the review queue and the reports.

export const FUNDRAISERS_NOT_READY =
  'Community fundraisers are almost here. Please check back soon.'

type KindRobotsFailure = {
  statusCode?: number
  status?: number
  data?: { message?: unknown; field?: unknown }
}

function failureOf(error: unknown) {
  const failure = (error && typeof error === 'object' ? error : {}) as KindRobotsFailure
  const status = failure.statusCode ?? failure.status ?? 502
  const message =
    typeof failure.data?.message === 'string' ? failure.data.message.slice(0, 300) : null
  const field = typeof failure.data?.field === 'string' ? failure.data.field.slice(0, 40) : null
  return { status, message, field }
}

export async function callFundraisers<T = Record<string, unknown>>(input: {
  path: string
  method?: 'GET' | 'POST' | 'PATCH'
  token?: string | null
  body?: Record<string, unknown>
}): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' }
  if (input.token) headers.authorization = `Bearer ${input.token}`
  if (input.body) headers['content-type'] = 'application/json'
  try {
    const result = await $fetch(resolveKindRobotsUrl(`/api/fundraisers${input.path}`), {
      method: input.method ?? 'GET',
      headers,
      timeout: 10_000,
      ...(input.body ? { body: input.body } : {}),
    })
    const body = (result ?? {}) as Record<string, unknown>
    if (body.success === false) {
      const status = typeof body.statusCode === 'number' ? body.statusCode : 400
      throw createError({
        statusCode: status >= 400 && status < 600 ? status : 400,
        message: typeof body.message === 'string' ? body.message.slice(0, 300) : 'Kind Robots could not finish that.',
        data: typeof body.field === 'string' ? { field: body.field.slice(0, 40) } : undefined,
      })
    }
    return body as T
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && !('response' in error)) throw error
    const failure = failureOf(error)
    throw createError({
      statusCode: failure.status >= 400 && failure.status < 600 ? failure.status : 502,
      message: failure.message ?? 'Kind Robots could not finish that. Please try again.',
      data: failure.field ? { field: failure.field } : undefined,
    })
  }
}

export function startFundraiserRoute(event: H3Event) {
  setHeader(event, 'Cache-Control', 'no-store')
  return requireRainbowBff(event)
}

export function optionalToken(event: H3Event) {
  return getOptionalRainbowBff(event)?.delegationToken ?? null
}

export function fundraiserIdOf(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid fundraiser id.' })
  }
  return id
}

export async function readCleanBody<T>(event: H3Event, clean: (body: unknown) => T): Promise<T> {
  const body = await readBody(event).catch(() => null)
  try {
    return clean(body)
  } catch (error) {
    if (error instanceof FundraiserInputError) {
      throw createError({ statusCode: 400, message: error.message, data: { field: error.field } })
    }
    throw error
  }
}

export function viewsOf(list: unknown): FundraiserView[] {
  return Array.isArray(list)
    ? list.map(toFundraiserView).filter((view): view is FundraiserView => view !== null)
    : []
}
