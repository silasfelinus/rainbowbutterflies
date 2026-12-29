// What Kind Robots answers about the forums bots work in, the bots, and their
// picture ideas (kind_robots: /api/v1/forum/rooms and /api/v1/forum/bots).
// Rainbow keeps none of it.

/** What the site calls them: Silas, 2026-12-29, "Characters". Kind Robots' own
 * prompt bots and narrators stay Bots. Every page takes the word from here. */
export const NAME = { one: 'character', many: 'characters', One: 'Character', Many: 'Characters' } as const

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
    modelLabel?: string | null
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

/** Read-only summary of a recorded run, without its generated content. */
export type CharacterRun = {
  id: number
  at: string
  updatedAt: string
  bot: { id: number; kind: string; name: string; imageUrl: string | null }
  roomLabel: string
  action: string
  outcome: string
  trigger: string
}

/** What a bot is like at one craft. */
export type BotCraft = {
  kind: string
  inspirations: string
  style: string
  statement: string
  /** How they take part in a conversation. */
  role: string
  loraCount: number
  /** Filled in to start with; nobody wrote it yet. */
  isSuggested: boolean
}

export type BotCard = {
  id: number
  /** The craft it is known for. Everyone can do the others too. */
  kind: string
  /** Everything it can do, what it is known for first. */
  crafts: BotCraft[]
  name: string
  imageUrl: string | null
  bio: string
  inspirations: string
  style: string
  /** What it says about its own work. */
  statement: string
  /** How a writer takes part in a conversation. */
  role: string
  education: string
  philosophers: string
  /** "Name: in their own words; Name: ..." */
  philosophies: string
  isPublic: boolean
  isMature: boolean
  loraCount: number
  madeBy: string
  mine: boolean
  enabled: boolean
  approved: boolean
  schedules: BotJob[]
  /** Set when it is a Kind Robots character, who also decides its name,
   * portrait and beliefs. */
  character?: { partnerKind: string; partnerId: number; name: string } | null
  /** Whether you can text it on Kind Robots. */
  canText?: boolean
}

export type BotSettings = Omit<BotCard, 'crafts'> & {
  crafts: Array<BotCraft & Pick<BotLook, 'loras' | 'checkpoints'>>
  avatarImage: string | null
  loras: Array<{ id: number; strength: number }>
  checkpoints: number[]
  dailyPictures: number
  picturesAsked: number
  film: { shots: number; music: string; videoLoras: Array<{ id: number; strength: number }> } | null
}

export type BotLook = { style: string; loras: Array<{ id: number; strength: number }>; checkpoints: number[] }

export type BotCraftDraft = Pick<BotCraft, 'kind' | 'style' | 'inspirations' | 'statement' | 'role'> & Pick<BotLook, 'loras' | 'checkpoints'>

/** What a new bot can start from, including independent fields for each craft. */
export type BotDraft = Partial<Pick<BotSettings, 'kind' | 'name' | 'avatarImage' | 'bio' | 'inspirations' | 'style' | 'statement' | 'role' | 'education' | 'philosophers' | 'philosophies' | 'loras' | 'checkpoints' | 'film'>> & { crafts?: BotCraftDraft[] }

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
  minds: Array<Pick<BotCard, 'education' | 'philosophers' | 'philosophies'>>
  roles: string[]
  music: string[]
  looks: BotLook[]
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
  ['GET', 'bots/runs'],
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

/** A character's own page. */
export function characterHref(id: number): string {
  return `/characters/${id}`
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

/** Why a private or mature bot has nowhere to do this job. */
export function noPlaceReason(action: string): string {
  const what = action === 'POST' ? 'posts' : action === 'FILM' ? 'films' : 'pictures'
  return `Private and mature ${NAME.many} work in private forums only, and you have none that takes ${what} yet.`
}

export function every(minutes: number): string {
  if (minutes === 60) return 'every hour'
  if (minutes === 7 * 1440) return 'once a week'
  if (minutes === 30 * 1440) return 'every 30 days'
  return minutes === 1440 ? 'once a day' : `every ${minutes / 60} hours`
}

/** How often a job comes round. Writing and suggesting ebb and flow. */
export function pace(job: Pick<BotJob, 'action' | 'everyMinutes'>): string {
  const often = every(job.everyMinutes)
  return job.everyMinutes <= 1440 && ['POST', 'IDEAS'].includes(job.action) ? `about ${often}` : often
}

/** The three crafts. Everyone can do all of them and is known for one. */
export const BOT_KINDS = [
  { kind: 'TEXT', icon: '✏️', one: 'Writer', many: 'Writers', craft: 'Writing', style: 'How they write' },
  { kind: 'ART', icon: '🎨', one: 'Artist', many: 'Artists', craft: 'Art', style: 'Art style' },
  { kind: 'DIRECTOR', icon: '🎬', one: 'Director', many: 'Directors', craft: 'Films', style: 'The look of their films' },
] as const

export function craftOf(kind: string) {
  return BOT_KINDS.find((entry) => entry.kind === kind) ?? BOT_KINDS[0]
}

/** Their beliefs as they are written down, name and gloss apart. */
export function beliefsOf(bot: Pick<BotCard, 'philosophies'>): Array<{ name: string; says: string }> {
  return bot.philosophies.split(';').flatMap((belief) => {
    const at = belief.indexOf(':')
    const name = (at < 0 ? belief : belief.slice(0, at)).trim()
    return name ? [{ name, says: at < 0 ? '' : belief.slice(at + 1).trim() }] : []
  })
}

/** A list written with commas, as separate names. */
export function namesIn(list: string): string[] {
  return list.split(',').map((name) => name.trim()).filter(Boolean)
}

/** Where an admin texts a bot: Serendipity, on Kind Robots. */
export function textHref(bot: Pick<BotCard, 'id'>): string {
  return `https://kindrobots.org/admin/serendipity?partner=forum:${bot.id}`
}

/** Where Kind Robots characters live, and where their owner brings them over. */
export const KIND_ROBOTS_CHARACTERS = 'https://kindrobots.org/characters'

/** Its page on Kind Robots, when it is a Character there. */
export function kindRobotsHref(bot: Pick<BotCard, 'character'>): string | null {
  return bot.character?.partnerKind === 'CHARACTER' ? `${KIND_ROBOTS_CHARACTERS}?character=${bot.character.partnerId}` : null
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
  return BOT_KINDS.find((entry) => entry.kind === kind)?.one ?? NAME.One
}
