// "We Gave AI 5 Seconds": the films Kind Robots makes and stores. They lasted
// fifteen seconds until 2026-12-29, and the addresses still say so. Rainbow only
// shows them. Everything from the API is checked before it reaches a page.

export const FILM_LINE = 'We gave AI five seconds to get your attention, this is what it made:'

/** A film from before that is fifteen seconds long and says so in its opening. */
export function filmLine(film: { finishedAt: string }): string {
  return film.finishedAt < '2026-12-29T07:03' ? FILM_LINE.replace('five', 'fifteen') : FILM_LINE
}

export type Film = {
  id: number
  title: string
  logline: string
  director: string
  author: string
  finishedAt: string
  videoPath: string
  widePath: string | null
  posterPath: string | null
  ideaUrl: string | null
  threadUrl: string | null
  shots: string[]
}

/** The film being made right now, or how the newest try ended. */
export type FilmNow = {
  state: 'MAKING' | 'STOPPED'
  director: string
  directorId: number | null
  step: string
  done: number
  total: number
}

export type FilmShelf = { available: boolean; films: Film[]; next: number | null; now?: FilmNow | null }

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** Media must be one of the film's own addresses on Kind Robots. */
function mediaPath(value: unknown, id: number): string | null {
  const path = text(value, 120)
  return new RegExp(`^/api/v1/fifteen-seconds/${id}/(?:video(?:\\?shape=wide)?|poster)$`).test(path) ? path : null
}

function forumPath(value: unknown): string | null {
  const id = /^https:\/\/rainbowbutterflies\.org\/forum\?thread=(\d+)$/.exec(text(value, 120))?.[1]
  return id ? `/forum?thread=${id}` : null
}

export function readFilmNow(value: unknown): FilmNow | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const progress = (row.progress ?? {}) as Record<string, unknown>
  const director = text(row.director, 200)
  if (!director || (row.state !== 'MAKING' && row.state !== 'STOPPED')) return null
  const count = (amount: unknown) => (Number.isSafeInteger(amount) && Number(amount) > 0 ? Number(amount) : 0)
  return {
    state: row.state,
    director,
    directorId: count(row.directorId) || null,
    step: text(row.state === 'MAKING' ? progress.label : row.reason, 160),
    done: count(progress.done),
    total: count(progress.total),
  }
}

export function readFilm(value: unknown): Film | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const id = Number(row.id)
  if (!Number.isSafeInteger(id) || id <= 0) return null
  const videoPath = mediaPath(row.videoPath, id)
  const title = text(row.title, 160)
  if (!videoPath || !title) return null
  return {
    id,
    title,
    logline: text(row.logline, 400),
    director: text(row.director, 200),
    author: text(row.author, 200),
    finishedAt: text(row.finishedAt, 40),
    videoPath,
    widePath: mediaPath(row.widePath, id),
    posterPath: mediaPath(row.posterPath, id),
    ideaUrl: forumPath(row.ideaUrl),
    threadUrl: forumPath(row.threadUrl),
    shots: (Array.isArray(row.shots) ? row.shots : [])
      // A film of one shot tells how it opens and how it ends.
      .flatMap((shot) => {
        const told = (shot ?? {}) as Record<string, unknown>
        return [text(told.picture, 600), text(told.ending, 600)]
      })
      .filter(Boolean)
      .slice(0, 6),
  }
}

export function readFilms(value: unknown): Film[] {
  return (Array.isArray(value) ? value : []).map(readFilm).filter((film): film is Film => film !== null)
}

export function filmCredit(film: Pick<Film, 'author' | 'director'>): string {
  const directed = film.director ? `Directed by ${film.director}` : 'Directed by an AI'
  return film.author ? `Idea by ${film.author} · ${directed}` : directed
}

/** A forum post that shows a film: its id, and the words without the address. */
export function filmInPost(content: string): { id: number; text: string } | null {
  const line = /(?:^|\n)[^\n]*https:\/\/rainbowbutterflies\.org\/fifteen-seconds\/(\d{1,9})\b[^\n]*/
  const id = Number(line.exec(content)?.[1])
  if (!id) return null
  return { id, text: content.replace(line, '').replace(/\n{3,}/g, '\n\n').trim() }
}
