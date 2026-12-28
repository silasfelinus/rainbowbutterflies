import { defineEventHandler, getQuery, setHeader } from 'h3'
import { readFilmNow, readFilms, type FilmShelf } from '../../../utils/filmsContract'
import { kindRobotsGet } from '../../utils/kindRobots'

type Answer = { success?: boolean; data?: { films?: unknown; next?: unknown; now?: unknown } }

// Finished films, newest first. If Kind Robots is unreachable or not updated
// yet, the page says the first film is on its way instead of failing.
export default defineEventHandler(async (event): Promise<FilmShelf> => {
  setHeader(event, 'Cache-Control', 'public, max-age=60')
  const before = Number(getQuery(event).before)
  const page = Number.isSafeInteger(before) && before > 0 ? `&before=${before}` : ''
  try {
    const answer = await kindRobotsGet<Answer>(`/api/v1/fifteen-seconds?limit=13${page}`)
    const next = Number(answer.data?.next)
    return {
      available: true,
      films: readFilms(answer.data?.films),
      now: readFilmNow(answer.data?.now),
      next: Number.isSafeInteger(next) && next > 0 ? next : null,
    }
  } catch {
    return { available: false, films: [], next: null }
  }
})
