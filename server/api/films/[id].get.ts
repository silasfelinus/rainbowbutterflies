import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { readFilm } from '../../../utils/filmsContract'
import { kindRobotsGet } from '../../utils/kindRobots'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const missing = () => createError({ statusCode: 404, statusMessage: 'Film not found' })
  if (!Number.isSafeInteger(id) || id <= 0) throw missing()
  const answer = await kindRobotsGet<{ data?: unknown }>(`/api/v1/fifteen-seconds/${id}`).catch(() => null)
  const film = readFilm(answer?.data)
  if (!film) throw missing()
  setHeader(event, 'Cache-Control', 'public, max-age=60')
  return film
})
