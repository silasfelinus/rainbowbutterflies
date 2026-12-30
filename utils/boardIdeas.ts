import { COLLECTIVE, FILM_BOARD } from './collectiveContract'

export type IdeaBoard = typeof COLLECTIVE | typeof FILM_BOARD

export type CommunityIdea = {
  id: number
  title: string
  body: string
  author: { kind: 'HUMAN' | 'GUEST'; displayName: string }
  createdAt: string
  weight: number
  viewerHasVoted: boolean
  official: boolean
}

export type BoardIdeaPage = {
  ideas: CommunityIdea[]
  pending?: CommunityIdea[]
  canModerate: boolean
  godModeAvailable?: boolean
}

export type IdeaWrite = {
  status: 'pending' | 'published'
  idea?: CommunityIdea
}

export function isIdeaBoard(value: string): value is IdeaBoard {
  return value === COLLECTIVE || value === FILM_BOARD
}

export function boardIdeaUpstream(path: string, method: string): string | null {
  const [board, id, action, extra] = path.split('/')
  if (!board || !isIdeaBoard(board) || extra !== undefined) return null
  if (id === undefined && (method === 'GET' || method === 'POST')) {
    return `/api/v1/forum/community-ideas/${board}`
  }
  if (!id || !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2_147_483_647) return null
  if (method === 'PUT' && action === 'vote') return `/api/v1/forum/community-ideas/${board}/${id}/vote`
  if (method === 'PATCH' && action === undefined) return `/api/admin/forum/community-ideas/${board}/${id}`
  return null
}

export function parseBoardIdeaWrite(method: string, raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const object = raw as Record<string, unknown>
  const keys = Object.keys(object)
  if (method === 'POST' && keys.length === 2 && typeof object.title === 'string' && typeof object.body === 'string') {
    const title = object.title.trim()
    const body = object.body.trim()
    return title && title.length <= 100 && body && body.length <= 1000 ? { title, body } : null
  }
  if (keys.length !== 1) return null
  const key = keys[0]
  if (!key || typeof object[key] !== 'boolean') return null
  if (method === 'PUT' && key === 'voted') return { voted: object.voted }
  if (method === 'PATCH' && key === 'official') return { official: object.official }
  if (method === 'PATCH' && key === 'published') return { published: object.published }
  return null
}
