import { foldPitchText } from '../../utils/missionPitchIdeaContract'

// Forgiving match from a visitor's suggestion to a pitch style. Case, accents,
// punctuation, plurals, joined or split words ("hip hop", "hiphop") and small
// typos all still match. The longest phrase wins inside a kind; any secret
// match beats a public one, because finding a secret is the fun part.

export type MatchKind = 'secret' | 'public'

export type StyleEntry = {
  kind: MatchKind
  slug: string
  aliases: string[]
}

export type StyleMatch = {
  kind: MatchKind
  slug: string
  alias: string
  exact: boolean
}

type Alias = {
  kind: MatchKind
  slug: string
  alias: string
  tokens: string[]
  joined: string
}

// Words whose final s is not a plural, so "news" never becomes "new".
const KEEP_S = new Set(['news', 'bus', 'yes', 'gas', 'this', 'plus', 'atlas', 'chaos', 'lens', 'asmr'])

function stem(token: string): string {
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss') && !token.endsWith('us') && !KEEP_S.has(token)) {
    return token.slice(0, -1)
  }
  return token
}

export function tokenizeSuggestion(text: string): string[] {
  const folded = foldPitchText(text)
  return folded ? folded.split(' ').map(stem) : []
}

// Optimal string alignment distance: a swapped pair of letters counts as one.
export function editDistance(a: string, b: string, limit = 3): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  const rows: number[][] = []
  for (let i = 0; i <= a.length; i++) {
    rows.push(new Array<number>(b.length + 1).fill(0))
    rows[i]![0] = i
  }
  for (let j = 0; j <= b.length; j++) rows[0]![j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        rows[i - 1]![j]! + 1,
        rows[i]![j - 1]! + 1,
        rows[i - 1]![j - 1]! + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, rows[i - 2]![j - 2]! + 1)
      }
      rows[i]![j] = best
    }
  }
  return rows[a.length]![b.length]!
}

// Short words must be exact, or "cat" would find "car".
export function allowedEdits(length: number): number {
  if (length >= 10) return 2
  if (length >= 7) return 1
  return 0
}

function close(given: string, wanted: string): 'exact' | 'near' | null {
  if (given === wanted) return 'exact'
  const allowance = allowedEdits(wanted.length)
  // Typos keep the first letter, so "eating" never finds "dating".
  if (!allowance || given[0] !== wanted[0]) return null
  return editDistance(given, wanted, allowance) <= allowance ? 'near' : null
}

export function buildAliasIndex(entries: StyleEntry[]): Alias[] {
  const index: Alias[] = []
  for (const entry of entries) {
    for (const alias of entry.aliases) {
      const tokens = tokenizeSuggestion(alias)
      if (!tokens.length) continue
      index.push({
        kind: entry.kind,
        slug: entry.slug,
        alias,
        tokens,
        joined: tokens.join(''),
      })
    }
  }
  return index
}

function matchAlias(words: string[], alias: Alias): 'exact' | 'near' | null {
  let found: 'exact' | 'near' | null = null
  const n = alias.tokens.length

  for (let start = 0; start + n <= words.length; start++) {
    let quality: 'exact' | 'near' = 'exact'
    let ok = true
    for (let k = 0; k < n; k++) {
      const result = close(words[start + k]!, alias.tokens[k]!)
      if (!result) {
        ok = false
        break
      }
      if (result === 'near') quality = 'near'
    }
    if (ok) {
      if (quality === 'exact') return 'exact'
      found = 'near'
    }
  }

  // "hiphop" for "hip hop", or "lo fi" for "lofi".
  for (let size = 1; size <= 3; size++) {
    if (size === n) continue
    for (let start = 0; start + size <= words.length; start++) {
      const joined = words.slice(start, start + size).join('')
      const result = close(joined, alias.joined)
      if (result === 'exact') return 'exact'
      if (result) found = 'near'
    }
  }

  return found
}

export function matchSuggestion(text: string, index: Alias[]): StyleMatch | null {
  const words = tokenizeSuggestion(text)
  if (!words.length) return null

  let best: (StyleMatch & { score: number }) | null = null
  for (const alias of index) {
    const result = matchAlias(words, alias)
    if (!result) continue
    const score =
      (alias.kind === 'secret' ? 10_000 : 0) +
      alias.joined.length * 10 +
      (result === 'exact' ? 5 : 0)
    if (!best || score > best.score) {
      best = { kind: alias.kind, slug: alias.slug, alias: alias.alias, exact: result === 'exact', score }
    }
  }

  if (!best) return null
  const { score: _score, ...match } = best
  return match
}
