import { createError, defineEventHandler, getHeader, readBody, setResponseHeaders } from 'h3'
import { getRainbowSiteOrigin } from '../../utils/authSession'
import { getOptionalRainbowBff } from '../../utils/rainbowBff'
import { kindRobotsAs } from '../../utils/kindRobots'
import { MALARIA_PROGRESS_PATH } from '../../utils/malariaProgress'
import { malariaStage } from '../../../utils/malariaProgressRules'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  if (getHeader(event, 'origin') !== getRainbowSiteOrigin()) throw createError({ statusCode: 403, message: 'Open the pitch on Rainbow Butterflies.' })
  const auth = getOptionalRainbowBff(event)
  if (!auth) return { recorded: false }
  const body = await readBody<{ slug?: unknown }>(event)
  const slug = body?.slug
  if (typeof slug !== 'string' || malariaStage(slug) < 0) throw createError({ statusCode: 400, message: 'Choose a Malaria pitch.' })
  await kindRobotsAs({ path: MALARIA_PROGRESS_PATH, token: auth.delegationToken, method: 'POST', body: { slug } })
  return { recorded: true }
})