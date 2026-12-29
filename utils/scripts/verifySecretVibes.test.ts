import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { secretVibes } from '../../server/data/secretVibes'
import { VIBE_CLUE_IDS, secretVibeClues, secretVibeFromClue } from '../../server/utils/secretVibeClues'
import { publicVibeAliases } from '../../server/data/publicVibeAliases'
import { buildAliasIndex, matchSuggestion, tokenizeSuggestion } from '../../server/utils/secretVibeMatch'
import { malariaVibes } from '../../app/data/malariaVibes'
import { SECRET_FACT_TOKENS, SECRET_SLIDER_TOKENS, secretTokensIn } from '../secretVibeSpec'
import { screenPitchIdea } from '../missionPitchIdeaContract'
import { isVaultPitch, normalizeMissionPitch } from '../missionMetricsContract'

const MECHANICS = ['cards', 'choices', 'catch', 'charge', 'slider', 'reveal', 'sequence', 'dial', 'stamp']
const publicSlugs = new Set(malariaVibes.map((vibe) => vibe.slug))
const factTokens = new Set<string>(SECRET_FACT_TOKENS)
const sliderTokens = new Set<string>([...SECRET_FACT_TOKENS, ...SECRET_SLIDER_TOKENS])

// Copy may only show numbers through fact tokens, and must stay kind.
const BANNED = [
  /\d+\s?%/,
  /\bmillion\b/i,
  /\bbillion\b/i,
  /saves? a life/i,
  /https?:\/\//i,
  /www\./i,
  /\b(kill|killer|murder|gun|guns|shoot|blood-soaked|gore|corpse)\b/i,
]

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((item) => strings(item, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => strings(item, out))
  return out
}

// Public aliases point at real public vibes.
for (const slug of Object.keys(publicVibeAliases)) assert.ok(publicSlugs.has(slug), `${slug} is not a public vibe`)
for (const slug of publicSlugs) assert.ok(publicVibeAliases[slug]?.length, `${slug} has no aliases`)

const seenSlugs = new Set<string>()
const aliasOwner = new Map<string, string>()
for (const [slug, aliases] of Object.entries(publicVibeAliases)) {
  for (const alias of aliases) {
    const key = tokenizeSuggestion(alias).join('')
    assert.ok(!aliasOwner.has(key) || aliasOwner.get(key) === slug, `alias "${alias}" is used twice (${aliasOwner.get(key)} and ${slug})`)
    aliasOwner.set(key, slug)
  }
}

for (const spec of secretVibes) {
  const where = `secret vibe ${spec.slug}`
  assert.match(spec.slug, /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/, `${where}: bad slug`)
  assert.ok(!seenSlugs.has(spec.slug), `${where}: duplicate slug`)
  assert.ok(!publicSlugs.has(spec.slug), `${where}: collides with a public vibe`)
  seenSlugs.add(spec.slug)
  assert.ok(spec.aliases.length >= 3, `${where}: needs at least three aliases`)
  for (const alias of spec.aliases) {
    const key = tokenizeSuggestion(alias).join('')
    assert.ok(key, `${where}: empty alias`)
    assert.ok(!aliasOwner.has(key) || aliasOwner.get(key) === spec.slug, `${where}: alias "${alias}" is already used by ${aliasOwner.get(key)}`)
    aliasOwner.set(key, spec.slug)
  }
  assert.ok(MECHANICS.includes(spec.mechanic.kind), `${where}: unknown mechanic`)
  for (const color of Object.values(spec.palette)) assert.match(color, /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, `${where}: palette must be hex`)

  const copy = strings({ ...spec, aliases: [], palette: {} })
  for (const text of copy) {
    for (const pattern of BANNED) assert.doesNotMatch(text, pattern, `${where}: "${text}" breaks ${pattern}`)
  }
  const allowed = spec.mechanic.kind === 'slider' ? sliderTokens : factTokens
  for (const text of copy) {
    for (const token of secretTokensIn(text)) assert.ok(allowed.has(token), `${where}: unknown token {${token}}`)
  }
  const mentionsFund = strings(spec.finale).join(' ')
  assert.match(mentionsFund, /Against Malaria Foundation|\{fundraiser\}/, `${where}: finale must name AMF or the fundraiser`)

  const mechanic = spec.mechanic
  switch (mechanic.kind) {
    case 'cards':
      assert.ok(mechanic.cards.length >= 3 && mechanic.cards.length <= 8, `${where}: 3 to 8 cards`)
      break
    case 'choices': {
      assert.ok(mechanic.scenes.start, `${where}: needs a start scene`)
      const ids = new Set(Object.keys(mechanic.scenes))
      const reachable = new Set<string>(['start'])
      const queue = ['start']
      let ends = false
      while (queue.length) {
        const scene = mechanic.scenes[queue.shift()!]!
        assert.ok(scene.options.length, `${where}: a scene with no options`)
        for (const option of scene.options) {
          if (option.next === 'end') ends = true
          else {
            assert.ok(ids.has(option.next), `${where}: option points at missing scene ${option.next}`)
            if (!reachable.has(option.next)) {
              reachable.add(option.next)
              queue.push(option.next)
            }
          }
        }
      }
      assert.ok(ends, `${where}: the scene play never ends`)
      assert.equal(reachable.size, ids.size, `${where}: unreachable scenes`)
      break
    }
    case 'catch':
      assert.ok(mechanic.goal >= 4 && mechanic.goal <= 12, `${where}: goal 4 to 12`)
      assert.ok(mechanic.cheers.length >= 1, `${where}: needs cheers`)
      break
    case 'charge':
      assert.ok(mechanic.goal >= 5 && mechanic.goal <= 30, `${where}: goal 5 to 30`)
      assert.ok(mechanic.stages.length >= 2, `${where}: needs stages`)
      break
    case 'slider':
      assert.ok(mechanic.min > 0 && mechanic.min < mechanic.max && mechanic.step > 0, `${where}: bad range`)
      assert.ok(mechanic.start >= mechanic.min && mechanic.start <= mechanic.max, `${where}: start out of range`)
      break
    case 'reveal':
      assert.ok(mechanic.columns * mechanic.rows >= 6 && mechanic.columns * mechanic.rows <= 40, `${where}: 6 to 40 tiles`)
      break
    case 'sequence':
      assert.ok(mechanic.steps.length >= 3 && mechanic.steps.length <= 7, `${where}: 3 to 7 steps`)
      assert.equal(new Set(mechanic.steps.map((step) => step.label)).size, mechanic.steps.length, `${where}: duplicate step`)
      break
    case 'dial':
      assert.ok(mechanic.stations.length >= 3 && mechanic.stations.length <= 7, `${where}: 3 to 7 stations`)
      break
    case 'stamp':
      assert.ok(mechanic.spots.length >= 3 && mechanic.spots.length <= 8, `${where}: 3 to 8 spots`)
      break
  }
}

// Secret names and titles never reach browser code.
function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesIn(path) : [path]
  })
}
const clientFiles = [...filesIn('app'), ...filesIn('utils').filter((path) => !path.includes('scripts'))]
const clientText = clientFiles.map((path) => readFileSync(path, 'utf8')).join('\n')
for (const spec of secretVibes) {
  assert.ok(!clientText.includes(spec.title), `${spec.slug}: its title appears in client code`)
  assert.ok(!clientText.includes(spec.tagline), `${spec.slug}: its tagline appears in client code`)
}
for (const path of clientFiles) {
  assert.doesNotMatch(readFileSync(path, 'utf8'), /server\/data\/secretVibes/, `${path} imports the secret list`)
}

// Matching is forgiving but not loose.
const index = buildAliasIndex([
  ...secretVibes.map((spec) => ({ kind: 'secret' as const, slug: spec.slug, aliases: spec.aliases })),
  ...Object.entries(publicVibeAliases).map(([slug, aliases]) => ({ kind: 'public' as const, slug, aliases })),
])
const expect = (text: string, kind: string | null, slug?: string) => {
  const match = matchSuggestion(text, index)
  if (kind === null) assert.equal(match, null, `"${text}" should not match, got ${match?.slug}`)
  else {
    assert.equal(match?.kind, kind, `"${text}" should be ${kind}, got ${match?.kind}:${match?.slug}`)
    if (slug) assert.equal(match?.slug, slug, `"${text}" should match ${slug}`)
  }
}
expect('western', 'secret', 'western')
expect('Westren please!', 'secret', 'western')
expect('a WILD-WEST showdown', 'secret', 'western')
expect('cowboys', 'secret', 'western')
expect('pirates of the bed net', 'secret', 'pirate')
expect('make it gothic', 'secret', 'goth')
expect('stand-up comedy', 'secret', 'standup')
expect('standup', 'secret', 'standup')
expect('zen garden', 'public', 'zen')
expect('a detective story', 'public', 'noir')
expect('space', 'public', 'mission-control')
expect('car', null)
expect('a recipe for soup', null)
expect('', null)
expect('new age chanting', null)
expect('healthy eating', null)
expect('biking', null)
expect('radio drama', null)
expect('in the form of a poem', null)

// Every built secret can be found by its own slug words and first alias.
for (const spec of secretVibes) {
  const match = matchSuggestion(spec.aliases[0]!, index)
  assert.equal(match?.slug, spec.slug, `${spec.slug}: its first alias finds ${match?.slug}`)
}


const seenClueSlugs = new Set<string>()
for (const clueId of VIBE_CLUE_IDS) {
  const clue = secretVibeClues(clueId)
  assert.ok(clue && clue.clues.length, `empty clue ${clueId}`)
  for (const { phrase, href, hint } of clue.clues) {
    const url = new URL(href, 'https://rainbowbutterflies.org')
    const slug = decodeURIComponent(url.pathname.slice('/malaria/'.length))
    assert.equal(url.origin, 'https://rainbowbutterflies.org')
    assert.equal(url.searchParams.get('clue'), clueId)
    assert.ok(hint.trim())
    assert.ok(!seenClueSlugs.has(slug), `duplicated clue for ${slug}`)
    seenClueSlugs.add(slug)
    assert.equal(secretVibeFromClue(slug, clueId)?.slug, slug)
    const wrongGroup = VIBE_CLUE_IDS.find((other) => clueId !== other)
    assert.equal(secretVibeFromClue(slug, wrongGroup), null)
    const screened = screenPitchIdea(phrase)
    assert.ok(screened.ok && !screened.flagged, `clue '${phrase}' cannot be entered`)
    expect(screened.text, 'secret', slug)
  }
}
assert.deepEqual([...seenClueSlugs].sort(), [...seenSlugs].sort())
assert.equal(secretVibeClues('not-a-clue'), null)
assert.equal(secretVibeClues(['sticky-note']), null)
assert.equal(secretVibeFromClue('not-built', 'sticky-note'), null)

// Screening happens before matching.
assert.equal(screenPitchIdea('see http://example.com').ok, false)
assert.equal(screenPitchIdea('western').ok, true)

// Votes and shares for a found style use vault- labels.
assert.equal(isVaultPitch('vault-western'), true)
assert.equal(normalizeMissionPitch('vault-western'), 'vault-western')
assert.equal(isVaultPitch('vault-'), false)

// The server routes keep the list server-side.
const post = readFileSync('server/api/mission/pitch-ideas.post.ts', 'utf8')
assert.match(post, /takePitchIdeaSlot/)
assert.match(post, /screenPitchIdea/)
assert.match(post, /screen\.flagged \? null/)
assert.match(post, /x-rainbow-vault-key/)
const one = readFileSync('server/api/mission/secret-vibes/[slug].get.ts', 'utf8')
assert.match(one, /That vibe is not on the menu \(yet\)\./)

console.log(`Secret vibes contract verified: ${secretVibes.length} built.`)
