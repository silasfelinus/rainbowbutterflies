import { defineEventHandler, setHeader } from 'h3'
import { kindRobotsAs } from '../../utils/kindRobots'
import { passKindRobotsError, sanitizeKindRobotsPageStyle } from '../../utils/pageStyle'
import { requireRainbowBff } from '../../utils/rainbowBff'

type MinePayload = Record<string, unknown> & { style?: unknown }

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const { user, delegationToken } = requireRainbowBff(event)
  const payload = await kindRobotsAs<MinePayload>({
    path: '/api/rainbow/homepage/mine',
    token: delegationToken,
  }).catch(passKindRobotsError)
  return {
    ...payload,
    userId: user.id,
    style: sanitizeKindRobotsPageStyle(payload?.style),
  }
})
