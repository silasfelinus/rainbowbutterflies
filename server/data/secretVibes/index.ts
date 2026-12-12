import type { SecretVibeSpec, SecretVibePage, SecretVibeTile } from '../../../utils/secretVibeSpec'
import { secretVibesBatch1 } from './batch1'

// Every built secret pitch style. Server only: the list never ships to a
// browser, and a style reaches the browser only after a visitor finds it.
// The full planned list (built or not) lives in Conductor at
// projects/rainbow-butterflies/SECRET-VIBES.md.
export const secretVibes: SecretVibeSpec[] = [...secretVibesBatch1]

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
