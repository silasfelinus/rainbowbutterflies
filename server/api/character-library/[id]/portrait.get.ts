import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3'
import { requireRainbowBff } from '../../../utils/rainbowBff'
import { resolveKindRobotsUrl } from '../../../utils/kindRobots'
import { readCharacterPortrait } from '../../../utils/characterPortraitResponse'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
  })
  const session = requireRainbowBff(event)
  const id = getRouterParam(event, 'id') ?? ''
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2_147_483_647) {
    throw createError({ statusCode: 404, message: 'Portrait not found.' })
  }

  const response = await fetch(resolveKindRobotsUrl('/api/creative-profiles/catalog/' + id + '/portrait'), {
    method: 'GET',
    headers: { accept: 'image/webp, image/png, image/jpeg', authorization: 'Bearer ' + session.delegationToken },
    redirect: 'manual',
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null)
  if (!response || response.status !== 200) {
    await response?.body?.cancel().catch(() => {})
    const denied = response && [401, 403, 404].includes(response.status)
    throw createError({ statusCode: denied ? 404 : 502, message: denied ? 'Portrait not found.' : 'Portrait unavailable.' })
  }
  const image = await readCharacterPortrait(response)
  if (!image) throw createError({ statusCode: 502, message: 'Portrait unavailable.' })
  setResponseHeaders(event, { 'Content-Type': image.type, 'Content-Length': String(image.body.byteLength) })
  return image.body
})