import { createError, defineEventHandler, getHeader, readBody, setHeader } from 'h3'
import { getRainbowSiteOrigin, setRainbowSessionPreference } from '../../utils/authSession'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const origin = getHeader(event, 'origin')
  if (!origin || origin !== getRainbowSiteOrigin()) {
    throw createError({ statusCode: 403, message: 'Open your session settings on Rainbow Butterflies.' })
  }
  const input = await readBody<{ keepSignedIn?: unknown }>(event)
  if (typeof input?.keepSignedIn !== 'boolean') {
    throw createError({ statusCode: 400, message: 'Choose whether to stay signed in.' })
  }
  if (!setRainbowSessionPreference(event, input.keepSignedIn)) {
    throw createError({ statusCode: 401, message: 'Sign in again to update your session settings.' })
  }
  return { keepSignedIn: input.keepSignedIn }
})
