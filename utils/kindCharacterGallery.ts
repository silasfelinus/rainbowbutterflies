export type KindCharacterCard = {
  id: number
  name: string
  species: string | null
  role: string | null
  title: string | null
  bio: string | null
  icon: string | null
  imagePath: string | null
  isPublic: boolean
  isMature: boolean
  botId: number | null
}

export type KindCharacterPage = { items: KindCharacterCard[]; nextCursor: string | null }
export type KindCharacterImport = {
  joined: { id: number; characterId: number | null; name: string }[]
  skipped: { name: string; reason: string }[]
}

const STATIC_PORTRAIT = /^\/(?:images\/(?:avatars|characters|dreams)|avatars|game-of-captains\/(?:redshirts|portraits|antagonists)|comet-city-academy\/identities|emperor-of-dust\/cast|monstress-convention\/portraits|crystal-street\/(?:villains|companions|avatars)|shifting-lands\/portraits|ecotone\/companions|zuzu-gamebook\/scenes|rainbow-princess-art\/comms|rainbow-princess-portraits|zuzu-showdown-portraits)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i
const PUBLIC_ART_API = /^\/api\/(?:art\/images\/[1-9]\d{0,9}\/file|deepheart\/art\/[1-9]\d{0,9})$/

function publicPortrait(value: string | null | undefined): string {
  const path = value?.trim()
  if (!path || path.startsWith('//') || /[\\%\s]/.test(path.split('?')[0]!)) return ''
  try {
    const url = new URL(path, 'https://kindrobots.org')
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return ''
    if (url.hostname === 'kindrobots.org') {
      if (STATIC_PORTRAIT.test(url.pathname) && !url.search) return url.href
      if (PUBLIC_ART_API.test(url.pathname)) {
        if (!url.search || (/^\?v=[a-z0-9:%._-]{1,100}$/i.test(url.search))) return url.href
      }
    }
    if (url.hostname === 'media.acrocatranch.com' && !url.search &&
      /^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(url.pathname)) return url.href
  } catch { return '' }
  return ''
}

export function kindCharacterPortrait(path: string | null): string {
  return publicPortrait(path)
}
