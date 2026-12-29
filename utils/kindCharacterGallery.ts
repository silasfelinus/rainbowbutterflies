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

export function kindCharacterPortrait(path: string | null): string {
  if (!path || path.startsWith('//') || path.includes('\\')) return ''
  try {
    const url = new URL(path, 'https://kindrobots.org')
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !['kindrobots.org', 'media.acrocatranch.com'].includes(url.hostname) ||
      (!url.pathname.startsWith('/images/') && !url.pathname.startsWith('/avatars/'))) return ''
    return url.href
  } catch { return '' }
}
