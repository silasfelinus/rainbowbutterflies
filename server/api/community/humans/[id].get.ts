import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { kindRobotsGet } from '../../../utils/kindRobots'
import { sanitizeKindRobotsPageStyle } from '../../../utils/pageStyle'

type HumanPayload = {
  success?: boolean
  human?: Record<string, unknown> & { pageStyle?: unknown }
}

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid community member id.' })
  }
  setHeader(event, 'Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  const payload = await kindRobotsGet<HumanPayload>(`/api/rainbow/directory/humans/${id}`)
  if (!payload?.human) return payload
  return {
    ...payload,
    human: {
      ...payload.human,
      pageStyle: sanitizeKindRobotsPageStyle(payload.human.pageStyle),
    },
  }
})
