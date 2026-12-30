import { createError, defineEventHandler, getQuery, setResponseHeaders } from 'h3'
import { configuredRainbowSessionSecret } from '../../utils/authSession'
import { checkClubView } from '../../utils/clubView'

export default defineEventHandler(event => {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
  })
  if (!checkClubView(getQuery(event).offer, configuredRainbowSessionSecret())) {
    throw createError({ statusCode: 404, message: 'That invitation isn’t available.' })
  }
  return {
    title: 'Super Secret Rainbow Club',
    pitch: 'You’ve seen every way we tell the story. This club is for people curious enough to look at it from every angle. Will you join us?',
  }
})
