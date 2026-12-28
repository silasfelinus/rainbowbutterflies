import assert from 'node:assert/strict'
import { MENU } from '../siteSections.ts'
import { existsSync, readFileSync } from 'node:fs'
import { arcadeCabinets, arcadeCabinetUrl, arcadeHallUrl } from '../../app/data/kindArcade.ts'
import { dailyGames, plannedGames } from '../../app/data/playGames.ts'
import { malariaVibes } from '../../app/data/malariaVibes.ts'
import { dailyMaze, isAtVillage, mazeShareText, moveInMaze, type Direction } from '../dailyMaze.ts'
import {
  claimQuest,
  emptyQuestState,
  questBoard,
  questBookProblems,
  recordEvergreenReceipt,
  recordQuestMetric,
} from '../quests/engine.ts'
import {
  QUEST_METRICS,
  badgeBoard,
  pageMetric,
  rainbowBadges,
  rainbowQuestBook,
  vibeFromPath,
} from '../rainbowQuests.ts'

// Play: Kind Arcade doorway, daily/weekly/evergreen quests, badges and the
// daily maze (Silas, 2026-12-12). Quests are about playing, learning and
// sharing. None may ask for or count a donation.

// ---- Quest book ----
assert.deepEqual(questBookProblems(rainbowQuestBook), [], 'quest book must be well formed')
const allQuests = [...rainbowQuestBook.daily, ...rainbowQuestBook.weekly, ...rainbowQuestBook.evergreen]
for (const quest of allQuests) {
  assert.ok((QUEST_METRICS as readonly string[]).includes(quest.metric), `${quest.id} uses unknown metric ${quest.metric}`)
  assert.doesNotMatch(`${quest.title} ${quest.description}`, /donat|give money|pay|\$|fundrais/i, `${quest.id} must not ask for money`)
}
assert.ok(!(QUEST_METRICS as readonly string[]).some(metric => /donat|fundraiser/.test(metric)), 'no metric may count giving')
for (const badge of rainbowBadges) {
  assert.doesNotMatch(`${badge.title} ${badge.detail}`, /donat|give money|pay|\$/i, `${badge.id} must not ask for money`)
}
assert.equal(rainbowQuestBook.evergreen.find(quest => quest.id === 'e-all-vibes')?.target, malariaVibes.length)

// Same day, same offer; three daily and three weekly quests.
const morning = new Date('2026-12-12T16:00:00Z')
const evening = new Date('2026-12-13T05:00:00Z') // still Dec 12 in Los Angeles
let state = emptyQuestState(morning)
const board = questBoard(rainbowQuestBook, state, morning)
assert.equal(board.filter(row => row.cadence === 'daily').length, 3)
assert.equal(board.filter(row => row.cadence === 'weekly').length, 3)
assert.deepEqual(
  questBoard(rainbowQuestBook, state, evening).filter(row => row.cadence === 'daily').map(row => row.quest.id),
  board.filter(row => row.cadence === 'daily').map(row => row.quest.id),
  'daily offer must hold for the whole Pacific day',
)

// Finish and claim one evergreen quest; claiming twice pays once.
state = recordEvergreenReceipt(state, 'vibe:classic', ['vibes-tried'], morning)
state = recordEvergreenReceipt(state, 'vibe:classic', ['vibes-tried'], morning)
assert.equal(state.evergreen.counts['vibes-tried'], 1, 'the same vibe counts once')
const first = claimQuest(rainbowQuestBook, state, 'e-first-vibe', morning)
assert.equal(first.stars, 1)
assert.equal(claimQuest(rainbowQuestBook, first.state, 'e-first-vibe', morning).stars, 0)

// Badges come from evergreen counters and sparkles.
let badgeState = recordQuestMetric(emptyQuestState(morning), 'maze-solved', 1, morning)
assert.ok(badgeBoard(badgeState).find(row => row.badge.id === 'maze-runner')?.earned)
assert.ok(!badgeBoard(badgeState).find(row => row.badge.id === 'maze-legend')?.earned)
assert.equal(new Set(rainbowBadges.map(badge => badge.id)).size, rainbowBadges.length, 'badge ids must be unique')

// Paths that count.
assert.equal(pageMetric('/forum'), 'forum-visit')
assert.equal(pageMetric('/agents/social/bluesky'), 'agents-visit')
assert.equal(pageMetric('/forumx'), null)
assert.equal(vibeFromPath('/malaria/punk'), 'punk')
assert.equal(vibeFromPath('/malaria/not-a-vibe'), null)

// ---- Kind Arcade ----
assert.ok(arcadeCabinets.length >= 30, 'link the whole hall, not a sample')
assert.equal(new Set(arcadeCabinets.map(cabinet => cabinet.slug)).size, arcadeCabinets.length)
assert.ok(arcadeCabinets.some(cabinet => cabinet.slug === 'kind-pinball' && cabinet.mission), 'AMI Village Rescue leads the mission row')
assert.ok(!arcadeCabinets.some(cabinet => cabinet.slug === 'zuzu-pinball'), 'private previews stay off Rainbow')
assert.equal(arcadeHallUrl('https://kindrobots.org/'), 'https://kindrobots.org/play/arcade')
assert.equal(arcadeCabinetUrl('https://kindrobots.org', arcadeCabinets.find(c => c.slug === 'butterfly-blaster')!), 'https://kindrobots.org/play/arcade?game=butterfly-blaster')
assert.equal(arcadeCabinetUrl('https://kindrobots.org', arcadeCabinets.find(c => c.slug === 'zuzu-showdown')!), 'https://kindrobots.org/play/zuzu-showdown')

// ---- Daily maze ----
const maze = dailyMaze('2026-12-12')
assert.deepEqual(dailyMaze('2026-12-12').cells, maze.cells, 'same day, same maze')
assert.notDeepEqual(dailyMaze('2026-12-13').cells, maze.cells, 'a new maze each day')
assert.ok(maze.par >= (maze.size - 1) * 2, 'par is at least the straight-line distance')
// Every cell is reachable (perfect maze): count open passages = cells - 1.
let passages = 0
for (const row of maze.cells) for (const cell of row) passages += [1, 2, 4, 8].filter(bit => cell & bit).length
assert.equal(passages / 2, maze.size * maze.size - 1)
// A wall-follower reaches the village.
let x = 0
let y = 0
let heading = 1
const order: Direction[] = ['up', 'right', 'down', 'left']
for (let steps = 0; steps < 10_000 && !isAtVillage(maze, x, y); steps++) {
  for (const turn of [1, 0, 3, 2]) {
    const direction = order[(heading + turn) % 4]!
    const next = moveInMaze(maze, x, y, direction)
    if (next) {
      ;({ x, y } = next)
      heading = (heading + turn) % 4
      break
    }
  }
}
assert.ok(isAtVillage(maze, x, y), 'the village must be reachable')
assert.equal(moveInMaze(maze, 0, 0, 'up'), null, 'the outer wall holds')
assert.match(mazeShareText('2026-12-12', 30, 30), /perfect/)
assert.doesNotMatch(mazeShareText('2026-12-12', 30, 30), /https?:/, 'result text carries no tracking link')

// ---- Pages ----
const pages = ['index', 'quests', 'achievements', 'arcade', 'daily-maze']
for (const name of pages) {
  const file = `app/pages/play/${name}.vue`
  assert.ok(existsSync(file), `${file} is missing`)
  const source = readFileSync(file, 'utf8')
  assert.match(source, /<main id="main-content"/, `${file} needs a main landmark`)
  assert.match(source, /prefers-reduced-motion/, `${file} must respect reduced motion`)
  assert.match(source, /@media\(max-width/, `${file} must fit phones`)
}
const arcadePage = readFileSync('app/pages/play/arcade.vue', 'utf8')
assert.match(arcadePage, /config\.public\.kindRobotsUrl/, 'arcade links come from the Kind Robots address in config')
assert.match(arcadePage, /rel="noopener noreferrer"/)
assert.doesNotMatch(arcadePage, /https?:\/\//, 'no hardcoded addresses in the arcade page')
assert.ok(MENU.some((item) => item.label === 'Play' && item.href === '/play'))
const home = readFileSync('app/pages/index.vue', 'utf8')
assert.match(home, /data-testid="home-play" href="\/play"/)
assert.match(readFileSync('app/components/malaria/share-sheet.vue', 'utf8'), /quests\.record\('pitch-share'\)/)
assert.match(readFileSync('app/composables/useMalariaVotes.ts', 'utf8'), /quests\.record\('pitch-vote'\)/)

// Quest progress stays in the browser: the composable makes no requests.
const composable = readFileSync('app/composables/useRainbowQuests.ts', 'utf8')
assert.doesNotMatch(composable, /\$fetch|useFetch|fetch\(/)

// Game picks are documented and point back to their pitches.
assert.ok(dailyGames.length >= 1 && plannedGames.length >= 4)
for (const game of [...dailyGames, ...plannedGames]) assert.match(game.pitch, /^pitches\//)
assert.ok(existsSync('docs/PLAY.md'))

console.log('play quests contract ok')
