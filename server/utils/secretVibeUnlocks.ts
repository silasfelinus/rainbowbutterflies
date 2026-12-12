import { kindRobotsGet } from './kindRobots'
import { normalizePitchSlug } from '../../utils/missionPitchIdeaContract'
import { findSecretVibe } from '../data/secretVibes'

type UnlockRow = { slug: string; unlockedOn: string; suggestionCount: number }
type UnlockResponse = { success: boolean; data: { unlocks: UnlockRow[] } | null }

const CACHE_MS = 15_000
let cache: { at: number; rows: UnlockRow[] } | null = null

// Found secret styles that are also built here. A slug Kind Robots knows but
// this build does not (an older image) is left out rather than shown broken.
export async function listFoundSecretVibes(): Promise<UnlockRow[]> {
  const now = Date.now()
  if (cache && now - cache.at < CACHE_MS) return cache.rows

  const response = await kindRobotsGet<UnlockResponse>('/api/v1/mission/pitch-unlocks')
  if (!response?.success || !response.data) throw new Error('unlocks unavailable')

  const rows = response.data.unlocks
    .map((row) => ({ ...row, slug: normalizePitchSlug(row.slug) ?? '' }))
    .filter((row) => row.slug && findSecretVibe(row.slug))
  cache = { at: now, rows }
  return rows
}

export function rememberFoundSecretVibe(slug: string, unlockedOn: string) {
  if (!cache) return
  if (cache.rows.some((row) => row.slug === slug)) return
  cache.rows = [...cache.rows, { slug, unlockedOn, suggestionCount: 1 }]
}
