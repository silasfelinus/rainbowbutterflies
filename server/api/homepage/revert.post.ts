import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { kindRobotsAs } from '../../utils/kindRobots'
import { passKindRobotsError } from '../../utils/pageStyle'
import { requireRainbowBff } from '../../utils/rainbowBff'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const { delegationToken } = requireRainbowBff(event)
  const body = (await readBody<{ to?: unknown }>(event)) ?? {}
  const to = body.to
  const valid =
    to === 'default' || to === 'previous' || (Number.isInteger(to) && Number(to) > 0)
  if (!valid) {
    throw createError({ statusCode: 400, message: 'Choose default, previous, or a saved look.' })
  }
  return await kindRobotsAs({
    path: '/api/rainbow/homepage/revert',
    token: delegationToken,
    method: 'POST',
    body: { to },
  }).catch(passKindRobotsError)
})
