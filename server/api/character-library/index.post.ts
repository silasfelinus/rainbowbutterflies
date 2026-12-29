import { createError, defineEventHandler, getHeader, readBody, setResponseHeaders } from 'h3'
import { getRainbowSiteOrigin } from '../../utils/authSession'
import { requireRainbowBff } from '../../utils/rainbowBff'
import { kindRobotsAs } from '../../utils/kindRobots'
import type { KindCharacterImport } from '../../../utils/kindCharacterGallery'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  if (getHeader(event, 'origin') !== getRainbowSiteOrigin()) {
    throw createError({ statusCode: 403, message: 'Open the character library on Rainbow Butterflies.' })
  }
  const session = requireRainbowBff(event)
  const ids: unknown = (await readBody<{ ids?: unknown } | null>(event))?.ids
  if (!Array.isArray(ids) || !ids.length || ids.length > 60 ||
    ids.some(id => !Number.isSafeInteger(id) || id <= 0 || id > 2147483647)) {
    throw createError({ statusCode: 400, message: 'Choose between 1 and 60 characters.' })
  }
  const result = await kindRobotsAs<{ success: boolean; data: KindCharacterImport }>({
    path: '/api/creative-profiles',
    method: 'POST',
    token: session.delegationToken,
    body: { partners: [...new Set(ids)].map(partnerId => ({ partnerKind: 'CHARACTER', partnerId })) },
  })
  return result.data
})
