<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { malariaFacts } from '~/data/malariaVibes'
import { dailyMaze, isAtVillage, mazeShareText, moveInMaze, E, N, S, W, type Direction } from '~~/utils/dailyMaze'
import { questDayKey } from '~~/utils/quests/engine'

const BEST_KEY = 'rb_maze_best'
const CELL = 40

const quests = useRainbowQuests()
const day = ref(questDayKey(new Date()))
const maze = computed(() => dailyMaze(day.value))
const x = ref(0)
const y = ref(0)
const moves = ref(0)
const bumps = ref(0)
const trail = ref<string[]>(['0,0'])
const won = ref(false)
const best = ref<number | null>(null)
const copied = ref(false)

const size = computed(() => maze.value.size * CELL)
const shareText = computed(() => mazeShareText(day.value, moves.value, maze.value.par))

// Walls are drawn for each closed side. Inner walls are shared, so only the
// north and west sides are drawn per cell, plus the outer south and east edges.
const walls = computed(() => {
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = []
  const { cells, size: n } = maze.value
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const cell = cells[row]![col]!
      const left = col * CELL
      const top = row * CELL
      if (!(cell & N)) lines.push({ x1: left, y1: top, x2: left + CELL, y2: top })
      if (!(cell & W)) lines.push({ x1: left, y1: top, x2: left, y2: top + CELL })
      if (row === n - 1 && !(cell & S)) lines.push({ x1: left, y1: top + CELL, x2: left + CELL, y2: top + CELL })
      if (col === n - 1 && !(cell & E)) lines.push({ x1: left + CELL, y1: top, x2: left + CELL, y2: top + CELL })
    }
  }
  return lines
})

const trailCells = computed(() => trail.value.map(key => key.split(',').map(Number) as [number, number]))

function readBest() {
  try {
    const stored = JSON.parse(localStorage.getItem(BEST_KEY) ?? 'null')
    best.value = stored && stored.day === day.value && typeof stored.moves === 'number' ? stored.moves : null
  } catch {
    best.value = null
  }
}

function saveBest() {
  if (best.value !== null && best.value <= moves.value) return
  best.value = moves.value
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify({ day: day.value, moves: moves.value }))
  } catch {}
}

function move(direction: Direction) {
  if (won.value) return
  const next = moveInMaze(maze.value, x.value, y.value, direction)
  if (!next) {
    bumps.value++
    return
  }
  x.value = next.x
  y.value = next.y
  moves.value++
  const key = `${next.x},${next.y}`
  if (!trail.value.includes(key)) trail.value = [...trail.value, key]
  if (isAtVillage(maze.value, next.x, next.y)) {
    won.value = true
    saveBest()
    quests.recordOncePerDay('maze-solved', day.value)
  }
}

function restart() {
  x.value = 0
  y.value = 0
  moves.value = 0
  bumps.value = 0
  trail.value = ['0,0']
  won.value = false
  copied.value = false
}

async function copyResult() {
  try {
    await navigator.clipboard.writeText(shareText.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2200)
  } catch {
    copied.value = false
  }
}

const KEYS: Record<string, Direction> = {
  ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left',
  w: 'up', d: 'right', s: 'down', a: 'left',
}

function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  const direction = KEYS[event.key] ?? KEYS[event.key.toLowerCase()]
  if (!direction) return
  event.preventDefault()
  move(direction)
}

// Swipes on the board move one step in the swipe's main direction.
let swipeStart: { x: number; y: number } | null = null
function onPointerDown(event: PointerEvent) {
  swipeStart = { x: event.clientX, y: event.clientY }
}
function onPointerUp(event: PointerEvent) {
  if (!swipeStart) return
  const dx = event.clientX - swipeStart.x
  const dy = event.clientY - swipeStart.y
  swipeStart = null
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
  if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left')
  else move(dy > 0 ? 'down' : 'up')
}

onMounted(() => {
  quests.load()
  day.value = questDayKey(new Date())
  readBest()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

useSeoMeta({
  title: 'Daily Maze',
  description: 'One maze a day, the same for everyone. Fly the butterfly and its bed net to the village.',
})
</script>

<template>
  <main id="main-content" class="maze-page">
    <header class="maze-hero">
      <a class="back" href="/dashboard#quests">← Quests</a>
      <h1>Daily maze.</h1>
      <p class="lede">Fly the butterfly 🦋 and its bed net to the village 🏡. Everyone gets the same maze today. Par is {{ maze.par }} moves.</p>
    </header>

    <div class="maze-layout">
      <section class="board-wrap" aria-label="Today’s maze">
        <div class="scoreline">
          <span>Moves <b>{{ moves }}</b></span>
          <span>Par <b>{{ maze.par }}</b></span>
          <ClientOnly><span v-if="best !== null">Best today <b>{{ best }}</b></span></ClientOnly>
        </div>
        <svg
          class="board"
          :viewBox="`-4 -4 ${size + 8} ${size + 8}`"
          role="img"
          :aria-label="`Maze, butterfly at column ${x + 1}, row ${y + 1}. Use arrow keys or the buttons to move.`"
          @pointerdown="onPointerDown"
          @pointerup="onPointerUp"
        >
          <rect x="0" y="0" :width="size" :height="size" rx="6" class="floor" />
          <rect
            v-for="[cx, cy] in trailCells"
            :key="`${cx},${cy}`"
            :x="cx * CELL + 4"
            :y="cy * CELL + 4"
            :width="CELL - 8"
            :height="CELL - 8"
            rx="8"
            class="trail"
          />
          <line v-for="(wall, index) in walls" :key="index" v-bind="wall" class="wall" />
          <text :x="size - CELL / 2" :y="size - CELL / 2" class="sprite" dominant-baseline="central" text-anchor="middle">🏡</text>
          <text :x="x * CELL + CELL / 2" :y="y * CELL + CELL / 2" class="sprite player" dominant-baseline="central" text-anchor="middle">🦋</text>
        </svg>

        <div class="dpad" aria-label="Move">
          <button type="button" class="up" aria-label="Move up" @click="move('up')">▲</button>
          <button type="button" class="left" aria-label="Move left" @click="move('left')">◀</button>
          <button type="button" class="right" aria-label="Move right" @click="move('right')">▶</button>
          <button type="button" class="down" aria-label="Move down" @click="move('down')">▼</button>
        </div>
        <p class="hint">Arrow keys, WASD, swipe the board, or tap the arrows.</p>
      </section>

      <aside class="side">
        <div v-if="won" class="win" role="status">
          <p class="win-title">🎉 Net delivered!</p>
          <p>{{ moves <= maze.par ? 'A perfect flight. The village is very impressed.' : `You made it in ${moves} moves. Par was ${maze.par}.` }}</p>
          <p class="fact">
            In real life, one bed net costs {{ malariaFacts.netCostLabel }} and protects about {{ malariaFacts.peoplePerNet }} people
            while they sleep. Malaria still took {{ malariaFacts.deathsPerYear }} lives in {{ malariaFacts.deathsYear }}
            ({{ malariaFacts.whoSource }}).
          </p>
          <div class="win-actions">
            <button type="button" class="copy" @click="copyResult">{{ copied ? 'Copied ✓' : 'Copy my result' }}</button>
            <button type="button" class="again" @click="restart">Fly it again</button>
          </div>
          <p class="next">
            <a href="/dashboard#quests">See your quests →</a>
            <a href="/malaria">Hear the pitch in a new vibe →</a>
          </p>
        </div>
        <div v-else class="howto">
          <p class="howto-title">How to play</p>
          <ul>
            <li>Find the path from the top-left corner to the village.</li>
            <li>Walls stop you; bumping costs nothing.</li>
            <li>Beat par for a perfect flight. A new maze comes at midnight Pacific.</li>
          </ul>
          <button type="button" class="again" @click="restart">Start over</button>
        </div>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.maze-page{width:min(1040px,calc(100% - 32px));margin:0 auto;padding:clamp(16px,3vh,34px) 0 40px}
.maze-hero{padding:clamp(20px,3.5vw,30px);border-radius:28px;background:radial-gradient(circle at 92% 0,rgba(255,210,63,.45),transparent 14rem),linear-gradient(130deg,#0f766e,#3ddc97);color:#fff;box-shadow:0 18px 40px rgba(15,118,110,.25)}
.back{display:inline-block;margin-bottom:10px;font-size:.85rem;font-weight:850;opacity:.9}
h1{margin:0;font-size:clamp(2.2rem,6vw,3.6rem);line-height:.95;letter-spacing:-.03em}
.lede{max-width:600px;margin:10px 0 0;line-height:1.5;opacity:.95}
.maze-layout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:18px;margin-top:18px;align-items:start}
.board-wrap{padding:16px;border-radius:24px;background:#fff;border:1px solid var(--line);box-shadow:var(--shadow)}
.scoreline{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:10px;font-size:.9rem;color:var(--muted);font-weight:700}
.scoreline b{color:var(--ink);font-size:1.05rem}
.board{display:block;width:100%;max-width:520px;margin:0 auto;touch-action:none;user-select:none}
.floor{fill:#f2fbf7}
.trail{fill:#c9f2e0}
.wall{stroke:#2a1d6b;stroke-width:4;stroke-linecap:round}
.sprite{font-size:24px}
.player{transition:x .12s ease,y .12s ease}
.dpad{display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,52px);gap:6px;justify-content:center;margin-top:14px}
.dpad button{border:0;border-radius:14px;background:#f1edff;color:#4b2aa8;font-size:1.2rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 #d6ccff}
.dpad button:active{transform:translateY(3px);box-shadow:0 1px 0 #d6ccff}
.dpad .up{grid-column:2;grid-row:1}
.dpad .left{grid-column:1;grid-row:2}
.dpad .down{grid-column:2;grid-row:2}
.dpad .right{grid-column:3;grid-row:2}
.hint{margin:10px 0 0;text-align:center;color:var(--muted);font-size:.8rem}
.side > div{padding:18px;border-radius:24px;background:#fff;border:1px solid var(--line);box-shadow:var(--shadow)}
.win{border-color:#3ddc97 !important;background:linear-gradient(160deg,#f0fff8,#fff) !important}
.win-title,.howto-title{margin:0 0 6px;font-size:1.3rem;font-weight:900}
.win p,.howto li{line-height:1.5}
.fact{padding:10px 12px;border-radius:14px;background:#fff7e6;font-size:.88rem}
.win-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.copy,.again{min-height:44px;padding:0 18px;border:0;border-radius:999px;font-weight:900;cursor:pointer}
.copy{background:linear-gradient(90deg,#3ddc97,#2fb37f);color:#fff;box-shadow:0 4px 0 #1f8a5f}
.again{background:#f1edff;color:#4b2aa8}
.next{display:grid;gap:6px;margin:14px 0 0;font-weight:800;color:#4b2aa8}
.howto ul{margin:0 0 12px;padding-left:18px;color:var(--muted)}
@media(prefers-reduced-motion:reduce){.player{transition:none}}
@media(max-width:820px){.maze-layout{grid-template-columns:1fr}}
</style>
