import type { SecretVibeSpec, SecretVibePage, SecretVibeTile } from '../../../utils/secretVibeSpec'
import { secretVibesBatch1 } from './batch1'
import { secretVibesBatch2 } from './batch2'
import { secretVibesBatch3 } from './batch3'
import { secretVibesBatch4 } from './batch4'
import { secretVibesBatch5 } from './batch5'

// Every built secret pitch style. Server only: the list never ships to a
// browser, and a style reaches the browser only after a visitor finds it.
// The full planned list (built or not) lives in Conductor at
// projects/rainbow-butterflies/SECRET-VIBES.md.
export const secretVibes: SecretVibeSpec[] = [
  ...secretVibesBatch1,
  ...secretVibesBatch2,
  ...secretVibesBatch3,
  ...secretVibesBatch4,
  ...secretVibesBatch5,
]

const bySlug = new Map(secretVibes.map((spec) => [spec.slug, spec]))

export function findSecretVibe(slug: string): SecretVibeSpec | null {
  return bySlug.get(slug) ?? null
}

export function secretVibeTile(spec: SecretVibeSpec, unlockedOn: string): SecretVibeTile {
  return {
    slug: spec.slug,
    name: spec.name,
    emoji: spec.emoji,
    tagline: spec.tagline,
    from: spec.palette.from,
    to: spec.palette.to,
    ink: spec.palette.ink,
    unlockedOn,
  }
}

export function secretVibePage(spec: SecretVibeSpec, unlockedOn: string): SecretVibePage {
  const { aliases: _aliases, ...page } = spec
  return { ...page, unlockedOn }
}
