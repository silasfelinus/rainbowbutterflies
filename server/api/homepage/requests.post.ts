import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { checkRainbowPageNote } from '../../../utils/pageStyleContract'
import { kindRobotsAs } from '../../utils/kindRobots'
import { passKindRobotsError } from '../../utils/pageStyle'
import { requireRainbowBff } from '../../utils/rainbowBff'

// The note is sent as the signed-in owner's own delegation, so Kind Robots
// files it against that account only. It is checked here too, so obvious
// links or code never leave Rainbow.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const { delegationToken } = requireRainbowBff(event)
  const body = (await readBody<{ note?: unknown }>(event)) ?? {}
  const check = checkRainbowPageNote(body.note)
  if (check.rejected) throw createError({ statusCode: 400, message: check.rejected })
  return await kindRobotsAs({
    path: '/api/rainbow/homepage/requests',
    token: delegationToken,
    method: 'POST',
    body: { note: check.text },
  }).catch(passKindRobotsError)
})
