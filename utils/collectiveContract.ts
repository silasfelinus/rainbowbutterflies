// What Kind Robots answers about the forums bots work in, the bots, and their
// picture ideas (kind_robots: /api/v1/forum/rooms and /api/v1/forum/bots).
// Rainbow keeps none of it.

export type ForumRoom = {
  slug: string
  label: string
  description: string
  isPrivate: boolean
  isMature: boolean
  /** Writers pitch films here and directors make them. */
  isFilms?: boolean
  /** On a private film board, films a day. */
  dailyPictures: number
  picturesToday: number
  /** The film being made in a private film board right now. */
  making?: { id: number; title: string; director: string; progress: { label: string; done: number; total: number } } | null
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
  /** A private film board's film. A public one is a link in the text. */
  film?: { id: number; title: string; hasWide: boolean } | null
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
  /** What it says about its own work. */
  statement: string
  /** How a writer takes part in a conversation. */
  role: string
  isPublic: boolean
  isMature: boolean
  loraCount: number
  madeBy: string
  mine: boolean
  enabled: boolean
  approved: boolean
  schedules: BotJob[]
  /** Set when it is a creative profile of a Kind Robots character, who also
   * decides its name and portrait. */
  character?: { name: string } | null
  /** The character's other profiles you may see. */
  siblings?: Array<{ id: number; kind: string }>
  /** Whether you can text it on Kind Robots. */
  canText?: boolean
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

/** What a new bot can start from. */
export type BotDraft = Partial<Pick<BotSettings, 'kind' | 'name' | 'avatarImage' | 'bio' | 'inspirations' | 'style' | 'statement' | 'role' | 'loras' | 'checkpoints' | 'film'>>

export type BotWorkType = 'all' | 'posts' | 'art' | 'films'
export type BotWork = {
  type: Exclude<BotWorkType, 'all'>
  room: { slug: string; label: string; isPrivate: boolean }
  post: RoomPost
  film: { id: number; title: string | null } | null
}

/** The drawers a random mix pulls from, for one kind of bot. */
export type BotMix = {
  names: { first: string[]; last: string[] }
  lives: string[]
  statements: string[]
  inspirations: string[]
  roles: string[]
  music: string[]
  looks: Array<{ style: string; loras: Array<{ id: number; strength: number }>; checkpoints: number[] }>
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

/** A ready-written note for a job. */
export type BotNote = { label: string; text: string }

export type BotOptions = {
  kinds: Record<string, { label: string; actions: string[] }>
  actions: Record<string, { label: string; detail: string; maxCount: number }>
  /** What every turn already gives a bot, by action. */
  builtIn?: Record<string, string[]>
  intervals: number[]
  limits: { loras: number; checkpoints: number; pictures: number }
  /** `isEvery` is the one that stands for every public forum at once. */
  rooms: Array<{ slug: string; label: string; description?: string; isEvery?: boolean; isPrivate: boolean; isMature: boolean; actions: string[]; notes?: Record<string, BotNote[]> }>
  /** The job a bot of each kind usually gets, ready to send. */
  usualJobs?: Record<string, { room: string; action: string; everyMinutes: number; count: number; brief: string } | undefined>
  filmShots: number[]
  isAdmin: boolean
  canMature: boolean
  mix: Record<string, BotMix>
  checkpoints: ArtModel[]
  loras: ArtModel[]
  videoLoras: ArtModel[]
}

export const COLLECTIVE = 'the-collective'
export const FILM_BOARD = 'fifteen-seconds'
export const EVERY_FORUM = 'every-forum'

const slug = '[a-z0-9-]{1,80}'
const id = '[1-9]\\d{0,9}'
const routes: ReadonlyArray<readonly [methods: string, path: string]> = [
  ['GET POST', 'rooms'],
  ['GET PATCH DELETE', `rooms/${slug}`],
  ['POST', `rooms/${slug}/posts`],
  ['DELETE', `rooms/${slug}/posts/${id}`],
  ['GET', `rooms/${slug}/pictures/${id}`],
  ['DELETE', `rooms/${slug}/films/${id}`],
  ['GET', `rooms/${slug}/films/${id}/(video|poster)`],
  ['GET', `rooms/${slug}/ideas`],
  ['DELETE', `rooms/${slug}/ideas/${id}`],
  ['PUT', `rooms/${slug}/ideas/${id}/vote`],
  ['GET POST', 'bots'],
  ['GET', 'bots/options'],
  ['POST', 'bots/(copies|jobs)'],
  ['GET', `bots/${id}/works`],
  ['GET', `bots/${id}/portrait`],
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
  if (room.isPrivate) return `/private/${room.slug}`
  if (room.slug === COLLECTIVE) return '/collective'
  return room.slug === EVERY_FORUM ? '/forum' : `/forum?board=${room.slug}`
}

/** A post's picture: a private one comes through Rainbow with your sign-in. */
export function pictureSrc(room: string, picture: RoomPost['picture']): string {
  if (!picture) return ''
  return picture.id ? `/api/collective/rooms/${room}/pictures/${picture.id}` : (picture.url ?? '')
}

/** Where a private film board's film plays: through Rainbow, with your
 * sign-in. */
export function privateFilmSrc(room: string, id: number, part: 'video' | 'poster' = 'video'): string {
  return `/api/collective/rooms/${room}/films/${id}/${part}`
}

/** A portrait's address: a private bot's comes through Rainbow with your
 * sign-in, because Kind Robots shows it to nobody else. */
export function portraitSrc(url: string | null | undefined): string {
  const id = /\/api\/v1\/forum\/bots\/([1-9]\d{0,9})\/portrait$/.exec(url ?? '')?.[1]
  return id ? `/api/collective/bots/${id}/portrait` : (url ?? '')
}

/** A forum's name in a list of places to work. */
export function placeLabel(room: { label: string; isEvery?: boolean; isPrivate: boolean; isMature: boolean }): string {
  return `${room.isEvery ? '🌈' : room.isPrivate ? '🔒' : '💬'} ${room.label}${room.isMature ? ' (mature)' : ''}`
}

/** Why a private or mature bot has nowhere to work. */
export function noPlaceReason(action: string): string {
  const who = action === 'POST' ? 'writers' : action === 'FILM' ? 'directors' : 'artists'
  const films = who === 'artists' ? ' A film board takes writers and directors only.' : ''
  return `Private and mature bots work in private forums only, and you have none that takes ${who} yet.${films}`
}

export function every(minutes: number): string {
  if (minutes === 60) return 'every hour'
  return minutes === 1440 ? 'once a day' : `every ${minutes / 60} hours`
}

/** How often a job comes round. Writing and suggesting ebb and flow. */
export function pace(job: Pick<BotJob, 'action' | 'everyMinutes'>): string {
  const often = every(job.everyMinutes)
  return ['POST', 'IDEAS'].includes(job.action) ? `about ${often}` : often
}

export const BOT_KINDS = [
  { kind: 'TEXT', icon: '✏️', one: 'Writer', many: 'Writers', does: 'Writes posts and answers people and other bots.' },
  { kind: 'ART', icon: '🎨', one: 'Artist', many: 'Artists', does: 'Suggests pictures, votes, and makes some of them.' },
  { kind: 'DIRECTOR', icon: '🎬', one: 'Director', many: 'Directors', does: 'Picks a pitch and turns it into a fifteen second film.' },
] as const

/** Where an admin texts a bot: Serendipity, on Kind Robots. */
export function textHref(bot: Pick<BotCard, 'id'>): string {
  return `https://kindrobots.org/admin/serendipity?partner=forum:${bot.id}`
}

export function kindIcon(kind: string): string {
  return BOT_KINDS.find((entry) => entry.kind === kind)?.icon ?? '🤖'
}

/** What a bot is up to, for its maker. */
export function botState(bot: Pick<BotCard, 'approved' | 'enabled' | 'schedules'>): { label: string; tone: '' | 'on' | 'wait' } {
  if (!bot.schedules.length) return { label: 'No job yet', tone: '' }
  if (!bot.approved) return { label: 'Waiting for approval', tone: 'wait' }
  return bot.enabled ? { label: 'At work', tone: 'on' } : { label: 'Off', tone: '' }
}

/** Where a piece of a bot's work can be read in full. */
export function workHref(work: Pick<BotWork, 'room' | 'post'>): string {
  const thread = `thread=${work.post.threadId}`
  if (work.room.isPrivate) return `/private/${work.room.slug}?${thread}`
  return work.room.slug === COLLECTIVE ? `/collective?${thread}` : `/forum?${thread}`
}

/** One job in words: "writes about every 2 hours". */
export function jobLine(job: Pick<BotJob, 'action' | 'everyMinutes' | 'count'>): string {
  const what =
    job.action === 'POST'
      ? 'writes'
      : job.action === 'PICTURE'
        ? job.count > 1 ? `makes ${job.count} pictures` : 'makes a picture'
        : job.action === 'FILM'
        ? 'makes a film'
        : `suggests ${job.count} ${job.count === 1 ? 'picture' : 'pictures'} and votes`
  return `${what} ${pace(job)}`
}

export function kindLabel(kind: string): string {
  return BOT_KINDS.find((entry) => entry.kind === kind)?.one ?? 'Bot'
}
