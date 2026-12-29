export type KindCharacterCard = {
  id: number
  name: string
  species: string | null
  role: string | null
  title: string | null
  bio: string | null
  icon: string | null
  imagePath: string | null
  hasOwnedPortrait?: boolean
  isPublic: boolean
  isMature: boolean
  botId: number | null
}

type Stat = 'charm' | 'empathy' | 'grace' | 'luck' | 'might' | 'wits'

/** Everything Kind Robots knows about one of your characters. */
export type KindCharacterDossier = {
  card: KindCharacterCard
  honorific: string | null
  class: string | null
  alignment: string | null
  gender: string | null
  designer: string | null
  presentation: string | null
  backstory: string | null
  personality: string | null
  drive: string | null
  quirks: string | null
  voice: string | null
  sampleResponse: string | null
  achievements: string | null
  stats: Record<Stat, string>
  mind: { education: string; philosophers: string; philosophies: string } | null
  crafts: { kind: string; inspirations: string; style: string; statement: string }[]
  /** Another member's character works once an admin has approved it. */
  needsApproval: boolean
}

export type KindCharacterPage = { items: KindCharacterCard[]; nextCursor: string | null }
export type KindCharacterImport = {
  joined: { id: number; characterId: number | null; name: string }[]
  skipped: { name: string; reason: string }[]
}

const STATIC_PORTRAIT = /^\/(?:images\/(?:avatars|characters|dreams|ruler-hooked|arcade\/save-the-plumber\/(?:cast|bosses))|avatars|game-of-captains\/(?:redshirts|portraits|antagonists)|comet-city-academy\/identities|emperor-of-dust\/cast|monstress-convention\/portraits|crystal-street\/(?:villains|companions|avatars)|shifting-lands\/portraits|ecotone\/companions|zuzu-gamebook\/scenes|rainbow-princess-art\/comms|rainbow-princess-portraits|zuzu-showdown-portraits)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i
const PUBLIC_ART_API = /^\/api\/(?:art\/images\/[1-9]\d{0,9}\/file|deepheart\/art\/[1-9]\d{0,9})$/

function publicPortrait(value: string | null | undefined, staticOnly: boolean): string {
  const path = value?.trim()
  if (!path || path.startsWith('//') || /[\\%\s]/.test(path.split('?')[0]!)) return ''
  try {
    const url = new URL(path, 'https://kindrobots.org')
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return ''
    if (url.hostname === 'kindrobots.org') {
      if (STATIC_PORTRAIT.test(url.pathname) && !url.search) return url.href
      if (!staticOnly && PUBLIC_ART_API.test(url.pathname)) {
        if (!url.search || (/^\?v=[a-z0-9:%._-]{1,100}$/i.test(url.search))) return url.href
      }
    }
    if (!staticOnly && url.hostname === 'media.acrocatranch.com' && !url.search &&
      /^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(url.pathname)) return url.href
  } catch { return '' }
  return ''
}

/** Never forward an arbitrary catalog image URL to a browser. */
export function safeKindCharacterImagePath(card: Pick<KindCharacterCard, 'imagePath' | 'isPublic' | 'hasOwnedPortrait'>): string | null {
  return publicPortrait(card.imagePath, card.isPublic !== true || card.hasOwnedPortrait === true) || null
}

/** Only what a card shows, whatever else Kind Robots sent along. */
export function kindCharacterCard(card: KindCharacterCard): KindCharacterCard {
  return {
    id: card.id, name: card.name, species: card.species, role: card.role, title: card.title, bio: card.bio,
    icon: card.icon, imagePath: safeKindCharacterImagePath(card), hasOwnedPortrait: card.hasOwnedPortrait === true,
    isPublic: card.isPublic, isMature: card.isMature, botId: card.botId,
  }
}

export function kindCharacterPortraits(card: KindCharacterCard): string[] {
  const sources: string[] = []
  if (card.hasOwnedPortrait === true && Number.isSafeInteger(card.id) && card.id > 0 && card.id <= 2_147_483_647) {
    sources.push('/api/character-library/' + card.id + '/portrait')
  }
  const fallback = safeKindCharacterImagePath(card)
  if (fallback) sources.push(fallback)
  return sources
}

const words = (value: string | null | undefined) => value?.trim() ?? ''

/** Who they are in a few words, each said once. Everyone on Kind Robots starts
 * as an "adventurer", so only a title somebody gave them counts. */
export function kindCharacterFacts(dossier: KindCharacterDossier): string[] {
  const { card, honorific } = dossier
  // The game or story they come from has a real title; a tool or an account that made them is lower case.
  const from = /[A-Z]/.test(dossier.designer ?? '') ? `From ${words(dossier.designer)}` : ''
  const facts = [honorific === 'adventurer' ? '' : honorific, card.title, card.role, dossier.class, card.species, dossier.gender, dossier.alignment, from]
  const said = new Set<string>()
  return facts.map(words).filter((fact) => {
    const key = fact.toLowerCase()
    if (!fact || said.has(key)) return false
    said.add(key)
    return true
  })
}

/** Their story in parts, leaving out a part that another one already tells. */
export function kindCharacterStory(dossier: KindCharacterDossier): { label: string; text: string }[] {
  const said = words(dossier.sampleResponse)
  const told: string[] = said ? [said] : []
  return [
    { label: 'Their story', text: dossier.backstory },
    { label: 'Personality', text: dossier.personality },
    { label: 'What they want', text: dossier.drive },
    { label: 'Quirks', text: dossier.quirks },
    { label: 'Appearance', text: dossier.presentation },
    { label: 'How they talk', text: dossier.voice },
    { label: 'Achievements', text: dossier.achievements },
  ].flatMap(({ label, text }) => {
    const clean = words(text).replace(/^VOICE:\s*/, '')
    if (!clean || told.some((other) => other.includes(clean))) return []
    told.push(clean)
    return [{ label, text: clean }]
  })
}

/** Everyone starts out common at everything, which says nothing. */
export function kindCharacterStats(dossier: KindCharacterDossier): { name: string; value: string }[] {
  const all = Object.entries(dossier.stats).map(([name, value]) => ({ name, value: value.toLowerCase() }))
  return all.every((stat) => stat.value === 'common') ? [] : all
}
