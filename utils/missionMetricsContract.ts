export const MISSION_EVENT_TYPES = [
  'visit',
  'return_visit',
  'fundraiser_click',
  'pitch_upvote',
  'pitch_downvote',
  'pitch_upvote_undo',
  'pitch_downvote_undo',
  'pitch_share',
] as const

export const MISSION_PITCH_EVENT_TYPES = [
  'pitch_upvote',
  'pitch_downvote',
  'pitch_upvote_undo',
  'pitch_downvote_undo',
  'pitch_share',
] as const

export const MISSION_SOURCES = [
  'direct',
  'rainbow',
  'kindrobots',
  'github',
  'bluesky',
  'fediverse',
  'mastodon',
  'reddit',
  'discord',
  'moltbook',
  'nexus-0',
  'openagents',
  'newsletter',
  'x',
  'meta',
  'youtube',
  'tiktok',
  'linkedin',
  'whatsapp',
  'email',
  'other',
] as const

export const MISSION_CAMPAIGNS = [
  'none',
  'founding',
  'agent-native-pilot',
  'open-social-pilot',
  'human-community-pilot',
  'butterfly-bounty',
  'useful-object-relay',
  'direct-fundraiser',
  'skeptical-chair',
  'pitch-share',
  'other',
] as const

export const MISSION_PLACEMENTS = [
  'home',
  'header',
  'hero',
  'impact',
  'footer',
  'pitch',
  'unknown',
] as const

export const MISSION_PITCHES = [
  'none',
  'classic',
  'sappy',
  'sarcastic',
  'rude',
  'heartstrings',
  'kawaii',
  'punk',
  'cartoon',
  'minimalist',
  'backrooms',
  'terminal',
  'pigeon',
  'telegraph',
  'maximalist',
  'cyberpunk',
  'artistic',
  'documentary',
  'infomercial',
  'sports',
  'noir',
  'medieval',
  'corporate',
  'zen',
  'mission-control',
  'quiz-show',
  'ransom',
  'other',
] as const

export const MISSION_SHARE_CHANNELS = [
  'none',
  'copy',
  'device',
  'bluesky',
  'x',
  'facebook',
  'reddit',
  'whatsapp',
  'linkedin',
  'email',
  'other',
] as const

export const PITCH_SHARE_CAMPAIGN = 'pitch-share'

const SHARE_CHANNEL_SOURCES: Record<string, string> = {
  bluesky: 'bluesky',
  x: 'x',
  facebook: 'meta',
  reddit: 'reddit',
  whatsapp: 'whatsapp',
  linkedin: 'linkedin',
  email: 'email',
}

export type MissionEventType = (typeof MISSION_EVENT_TYPES)[number]
export type MissionSource = (typeof MISSION_SOURCES)[number]
export type MissionCampaign = (typeof MISSION_CAMPAIGNS)[number]
export type MissionPlacement = (typeof MISSION_PLACEMENTS)[number]
// A secret pitch style that visitors have found is labelled vault-<slug>.
// Kind Robots only accepts a vault label for a style in MissionPitchUnlock.
export const VAULT_PITCH_PREFIX = 'vault-'
const VAULT_PITCH_PATTERN = /^vault-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/

export type MissionPitch =
  | (typeof MISSION_PITCHES)[number]
  | `${typeof VAULT_PITCH_PREFIX}${string}`
export type MissionShareChannel = (typeof MISSION_SHARE_CHANNELS)[number]
export type MissionPitchEventType = (typeof MISSION_PITCH_EVENT_TYPES)[number]

export type MissionEventInput = {
  event: MissionEventType
  source: MissionSource
  campaign: MissionCampaign
  placement: MissionPlacement
  pitch: MissionPitch
  channel: MissionShareChannel
}

export type MissionPitchTally = {
  pitch: string
  up: number
  down: number
  shares: number
  sharesByChannel: Array<{ channel: string; count: number }>
}

const DIMENSION_MAX_LENGTH = 48

export function normalizeMissionDimension(value: unknown, fallback: string): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return fallback

  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, DIMENSION_MAX_LENGTH)
    .replace(/-+$/g, '')

  return normalized || fallback
}

function bucketDimension<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  fallback: T[number],
  unknown: T[number],
): T[number] {
  const normalized = normalizeMissionDimension(value, fallback)
  return (allowed as readonly string[]).includes(normalized)
    ? (normalized as T[number])
    : unknown
}

export function normalizeMissionSource(value: unknown): MissionSource {
  return bucketDimension(value, MISSION_SOURCES, 'direct', 'other')
}

export function normalizeMissionCampaign(value: unknown): MissionCampaign {
  return bucketDimension(value, MISSION_CAMPAIGNS, 'none', 'other')
}

export function normalizeMissionPlacement(value: unknown): MissionPlacement {
  return bucketDimension(value, MISSION_PLACEMENTS, 'unknown', 'unknown')
}

export function isMissionPitchEventType(
  value: unknown,
): value is MissionPitchEventType {
  return (
    typeof value === 'string' &&
    (MISSION_PITCH_EVENT_TYPES as readonly string[]).includes(value)
  )
}

export function isVaultPitch(value: unknown): value is `vault-${string}` {
  return typeof value === 'string' && VAULT_PITCH_PATTERN.test(value)
}

export function normalizeMissionPitch(value: unknown): MissionPitch {
  const normalized = normalizeMissionDimension(value, 'none')
  if (isVaultPitch(normalized)) return normalized
  return bucketDimension(value, MISSION_PITCHES, 'none', 'other')
}

export function normalizeMissionShareChannel(
  value: unknown,
): MissionShareChannel {
  return bucketDimension(value, MISSION_SHARE_CHANNELS, 'none', 'other')
}

export function normalizeMissionEventInput(value: unknown): MissionEventInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>

  if (
    typeof row.event !== 'string' ||
    !(MISSION_EVENT_TYPES as readonly string[]).includes(row.event)
  ) {
    return null
  }

  const event = row.event as MissionEventType
  const pitchEvent = isMissionPitchEventType(event)
  const pitch = pitchEvent ? normalizeMissionPitch(row.pitch) : 'none'
  if (pitchEvent && pitch === 'none') return null

  return {
    event,
    source: normalizeMissionSource(row.source),
    campaign: normalizeMissionCampaign(row.campaign),
    placement: normalizeMissionPlacement(row.placement),
    pitch,
    channel:
      event === 'pitch_share' ? normalizeMissionShareChannel(row.channel) : 'none',
  }
}

export function kindRobotsMissionEventBody(
  input: MissionEventInput,
): Record<string, string> {
  const body: Record<string, string> = {
    event: input.event,
    source: input.source,
    campaign: input.campaign,
    placement: input.placement,
  }

  // Older Kind Robots builds reject unknown fields, so visits and fundraiser
  // clicks never carry the pitch labels.
  if (isMissionPitchEventType(input.event)) {
    body.pitch = input.pitch
    if (input.event === 'pitch_share') body.channel = input.channel
  }

  return body
}

export function pitchShareUrl(url: string, channel: string): string {
  const shared = new URL(url)
  const source = SHARE_CHANNEL_SOURCES[channel]
  if (source) shared.searchParams.set('utm_source', source)
  shared.searchParams.set('utm_campaign', PITCH_SHARE_CAMPAIGN)
  return shared.toString()
}

export function missionAttributionFromQuery(
  query: Record<string, unknown>,
): { source: MissionSource; campaign: MissionCampaign } {
  return {
    source: normalizeMissionSource(query.utm_source ?? query.source),
    campaign: normalizeMissionCampaign(query.utm_campaign ?? query.campaign),
  }
}
