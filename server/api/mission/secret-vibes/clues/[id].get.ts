import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3'
import { secretVibeClues } from '../../../../utils/secretVibeClues'

export default defineEventHandler((event) => {
  const data = secretVibeClues(getRouterParam(event, 'id'))
  if (!data) throw createError({ statusCode: 404, statusMessage: 'That clue was not found.' })
  setResponseHeaders(event, {
    'Cache-Control': 'public, max-age=60',
    'X-Robots-Tag': 'noindex',
  })
  return { success: true, data }
})
