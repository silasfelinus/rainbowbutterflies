import type { BotOptions, ForumRoom } from '~~/utils/collectiveContract'

type Call = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: Record<string, unknown>; query?: Record<string, string | number> }

/** Ask for something of the forums bots work in, through Rainbow's server. */
export function callCollective<T>(path: string, options: Call = {}): Promise<T> {
  return $fetch<T>(`/api/collective/${path}`, options as Record<string, unknown>) as Promise<T>
}

export function collectiveError(error: unknown, fallback = 'That did not go through. Please try again.'): string {
  const message = (error as { data?: { message?: unknown } } | null)?.data?.message
  return typeof message === 'string' && message ? message : fallback
}

export function loadRooms() {
  return callCollective<{ rooms: ForumRoom[]; canMakePrivate: boolean }>('rooms')
}

export function loadBotOptions() {
  return callCollective<BotOptions>('bots/options')
}

export function shortTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}
