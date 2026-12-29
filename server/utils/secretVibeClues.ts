import { secretVibes } from '../data/secretVibes'
import type { SecretVibeSpec } from '../../utils/secretVibeSpec'

export const VIBE_CLUE_IDS = ['sticky-note', 'wing', 'lantern', 'envelope'] as const
type VibeClueId = (typeof VIBE_CLUE_IDS)[number]

const titles: Record<VibeClueId, string> = {
  'sticky-note': 'The yellow note',
  wing: 'Behind the butterfly wing',
  lantern: 'In the lantern light',
  envelope: 'Inside the sealed envelope',
}

// Keep the first discovery short. Deal every remaining vibe into the other
// three objects in stable catalog order, so future styles are covered too.
function clueOf(index: number): VibeClueId {
  return index < 7 ? 'sticky-note' : VIBE_CLUE_IDS[1 + ((index - 7) % 3)]!
}

function clueId(value: unknown): VibeClueId | null {
  return typeof value === 'string' && VIBE_CLUE_IDS.includes(value as VibeClueId)
    ? value as VibeClueId
    : null
}

export function clueVibeHref(slug: string, id: VibeClueId): string {
  return `/malaria/${encodeURIComponent(slug)}?clue=${id}`
}

export function secretVibeFromClue(slug: string, value: unknown): SecretVibeSpec | null {
  const id = clueId(value)
  const index = secretVibes.findIndex((spec) => spec.slug === slug)
  return id && index >= 0 && clueOf(index) === id ? secretVibes[index]! : null
}

export function secretVibeClues(value: unknown) {
  const id = clueId(value)
  if (!id) return null
  return {
    title: titles[id],
    clues: secretVibes.flatMap((spec, index) => clueOf(index) === id
      ? [{ phrase: spec.aliases[0] ?? spec.name, hint: spec.tagline, href: clueVibeHref(spec.slug, id) }]
      : []),
  }
}
