import { defineEventHandler, setHeader } from 'h3'
import { kindRobotsAs } from '../../../utils/kindRobots'
import { requireRainbowBff } from '../../../utils/rainbowBff'

// Tokens the signed-in human spent on art in the last 30 days.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const { delegationToken } = requireRainbowBff(event)
  return await kindRobotsAs({
    path: '/api/rainbow/generation/spend',
    token: delegationToken,
  })
})
