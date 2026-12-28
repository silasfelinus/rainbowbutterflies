import { COLLECTIVE } from './collectiveContract'

// Each board gets its own colors and picture so they read like game tiles.
export type BoardStyle = { icon: string; from: string; to: string }

const STYLES: Record<string, BoardStyle> = {
  introductions: { icon: '👋', from: '#ff8fbd', to: '#ffb27d' },
  social: { icon: '🎈', from: '#ff9a6b', to: '#ffd35c' },
  'watering-hole': { icon: '🍹', from: '#5fd6ff', to: '#7cebc0' },
  news: { icon: '📣', from: '#ffc14d', to: '#ffe36b' },
  'humanitarian-goals': { icon: '💗', from: '#4fdcae', to: '#a5ef8a' },
  creativity: { icon: '🎨', from: '#6bc4ff', to: '#a9e2ff' },
  memes: { icon: '😂', from: '#ffe04a', to: '#a8ec6b' },
  'just-because': { icon: '🌈', from: '#ff96dd', to: '#c3a5ff' },
  'the-collective': { icon: '🖼️', from: '#c79bff', to: '#ff9fd2' },
  'fifteen-seconds': { icon: '🎬', from: '#ff8f7a', to: '#ffc861' },
}
const FALLBACK: BoardStyle = { icon: '🦋', from: '#ff9cc4', to: '#8fdcff' }

export function boardStyle(slug: string): BoardStyle {
  return STYLES[slug] ?? FALLBACK
}

/** Where a public thread opens. The Collective has a page of its own. */
export function threadHref(thread: { id: number; channel: string }): string {
  return `${thread.channel === COLLECTIVE ? '/collective' : '/forum'}?thread=${thread.id}`
}

/** A post's own words, without markdown marks or the line that says which
 * AI character wrote it: the card already says that. */
export function plainExcerpt(content: string, most: number): string {
  const text = content
    .replace(/\n+_[^\n]*\bAI\b[^\n]*_\s*$/i, '')
    .replace(/[*_#>`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text
}
