import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { kindRobotsAs } from '../../../utils/kindRobots'
import { passKindRobotsError } from '../../../utils/pageStyle'
import { requireRainbowBff } from '../../../utils/rainbowBff'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const { delegationToken } = requireRainbowBff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid note id.' })
  }
  return await kindRobotsAs({
    path: `/api/rainbow/homepage/requests/${id}`,
    token: delegationToken,
    method: 'DELETE',
  }).catch(passKindRobotsError)
})
