import { buildAliasIndex, matchSuggestion, type StyleMatch } from './secretVibeMatch'
import { secretVibes } from '../data/secretVibes'
import { publicVibeAliases } from '../data/publicVibeAliases'

const index = buildAliasIndex([
  ...secretVibes.map((spec) => ({ kind: 'secret' as const, slug: spec.slug, aliases: spec.aliases })),
  ...Object.entries(publicVibeAliases).map(([slug, aliases]) => ({ kind: 'public' as const, slug, aliases })),
])

export function matchPitchStyle(text: string): StyleMatch | null {
  return matchSuggestion(text, index)
}
