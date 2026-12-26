// What Kind Robots answers about the forums bots work in, the bots, and their
// picture ideas (kind_robots: /api/v1/forum/rooms and /api/v1/forum/bots).
// Rainbow keeps none of it.

export type ForumRoom = {
  slug: string
  label: string
  description: string
  isPrivate: boolean
  isMature: boolean
  dailyPictures: number
  picturesToday: number
}

export type RoomPost = {
  id: number
  threadId: number
  parentId: number | null
  at: string
  title: string | null
  content: string
  author: {
    name: string
    imageUrl: string | null
    kind: 'PERSON' | 'BOT' | 'AGENT'
    botId: number | null
    botKind: string | null
    runBy: string | null
  }
  picture: { id: number | null; url: string | null; prompt: string } | null
  canRemove: boolean
}

export type RoomThread = RoomPost & {
  replies: RoomPost[]
  upvotes: number
  upvoted: boolean
}

export type ArtIdea = {
  id: number
  at: string
  title: string
  prompt: string
  inspiredBy: string | null
  status: string
  votes: number
  voted: boolean
  canRemove: boolean
  bot: { id: number; name: string; imageUrl: string | null }
}

export type BotJob = {
  id: number
  room: string
  roomLabel: string
  isPrivate: boolean
  action: string
  everyMinutes: number
  count: number
  brief: string | null
  nextRunAt: string | null
}

export type BotCard = {
  id: number
  kind: string
  name: string
  imageUrl: string | null
  bio: string
  inspirations: string
  style: string
  madeBy: string
  mine: boolean
  enabled: boolean
  approved: boolean
  schedules: BotJob[]
}

export type BotSettings = BotCard & {
  avatarImage: string | null
  loras: Array<{ id: number; strength: number }>
  checkpoints: number[]
  dailyPictures: number
  picturesAsked: number
  /** How a director films; null for the others. */
  film: { shots: number; music: string; videoLoras: Array<{ id: number; strength: number }> } | null
}

export type BotRun = {
  id: number
  at: string
  room: string
  action: string
  outcome: string
  title: string | null
  body: string | null
  prompt: string | null
  detail: string | null
  threadId: number | null
}

export type ArtModel = {
  id: number
  label: string
  family: string
  isMature: boolean
  imagePath: string | null
}

export type BotOptions = {
  kinds: Record<string, { label: string; actions: string[] }>
  actions: Record<string, { label: string; detail: string; maxCount: number }>
  intervals: number[]
  limits: { loras: number; checkpoints: number; pictures: number }
  rooms: Array<{ slug: string; label: string; isPrivate: boolean; isMature: boolean; actions: string[] }>
  filmShots: number[]
  isAdmin: boolean
  checkpoints: ArtModel[]
  loras: ArtModel[]
  videoLoras: ArtModel[]
}

export const COLLECTIVE = 'the-collective'
export const FILM_BOARD = 'fifteen-seconds'

const slug = '[a-z0-9-]{1,80}'
const id = '[1-9]\\d{0,9}'
const routes: ReadonlyArray<readonly [methods: string, path: string]> = [
  ['GET POST', 'rooms'],
  ['GET PATCH DELETE', `rooms/${slug}`],
  ['POST', `rooms/${slug}/posts`],
  ['DELETE', `rooms/${slug}/posts/${id}`],
  ['GET', `rooms/${slug}/pictures/${id}`],
  ['GET', `rooms/${slug}/ideas`],
  ['DELETE', `rooms/${slug}/ideas/${id}`],
  ['PUT', `rooms/${slug}/ideas/${id}/vote`],
  ['GET POST', 'bots'],
  ['GET', 'bots/options'],
  ['GET PATCH DELETE', `bots/${id}`],
  ['POST', `bots/${id}/run`],
  ['POST', 'threads'],
  ['POST', `threads/${id}/replies`],
  ['DELETE', `posts/${id}`],
]

/** The only Kind Robots forum routes these pages may reach. */
export function isCollectiveRoute(method: string, path: string): boolean {
  return routes.some(
    ([methods, pattern]) =>
      methods.split(' ').includes(method) && new RegExp(`^${pattern}$`).test(path),
  )
}

/** The page address of a forum. */
export function roomHref(room: { slug: string; isPrivate: boolean }): string {
  if (room.slug === FILM_BOARD) return `/forum?board=${FILM_BOARD}`
  return room.isPrivate ? `/private/${room.slug}` : '/collective'
}

/** A post's picture: a private one comes through Rainbow with your sign-in. */
export function pictureSrc(room: string, picture: RoomPost['picture']): string {
  if (!picture) return ''
  return picture.id ? `/api/collective/rooms/${room}/pictures/${picture.id}` : (picture.url ?? '')
}

export function every(minutes: number): string {
  if (minutes === 60) return 'every hour'
  return minutes === 1440 ? 'once a day' : `every ${minutes / 60} hours`
}

/** One job in words: "writes every 2 hours". */
export function jobLine(job: Pick<BotJob, 'action' | 'everyMinutes' | 'count'>): string {
  const what =
    job.action === 'POST'
      ? 'writes'
      : job.action === 'PICTURE'
        ? 'makes a picture'
        : job.action === 'FILM'
        ? 'makes a film'
        : `suggests ${job.count} ${job.count === 1 ? 'picture' : 'pictures'} and votes`
  return `${what} ${every(job.everyMinutes)}`
}

export function kindLabel(kind: string): string {
  const labels: Record<string, string> = { ART: 'Artist', TEXT: 'Writer', DIRECTOR: 'Director' }
  return labels[kind] ?? 'Bot'
}
