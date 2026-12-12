<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Backrooms: you noclipped into a fundraiser. Walk the yellow rooms with the
// arrow buttons or arrow keys, read the signs, find the EXIT. Calm. Very calm.
type Dir = 'north' | 'south' | 'east' | 'west'
type Room = { no: string; x: number; y: number; sign: string; prop?: string; exit?: boolean; vending?: boolean }

const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const synth = useTinySynth()

const rooms: Room[] = [
  { no: '0001', x: 0, y: 0, prop: '🪑', sign: 'You noclipped into a fundraiser. Do not panic. The carpet is damp, but it means well. Use the arrows to walk. There is an exit. There is always an exit.' },
  { no: '0002', x: 1, y: 0, sign: `MEMO: Malaria caused an estimated ${facts.casesPerYear} cases in ${facts.deathsYear} (${facts.whoSource}). This room has been informed and is taking it very seriously.` },
  { no: '0003', x: 2, y: 0, prop: '🕰️', sign: 'Malaria is spread by the bites of infected Anopheles mosquitoes, mostly between dusk and dawn. It is always a little bit dusk in here. Nobody minds. Nobody has ever minded.' },
  { no: '0005', x: 0, y: 1, sign: `A long-lasting insecticide-treated net costs ${facts.netCostLabel}. Someone taped a penny to this sign. It was a kind thought. It was not enough. You might be.` },
  { no: '0008', x: 1, y: 1, prop: '🥤', vending: true, sign: 'A vending machine hums here. It does not take money. It only shows you what money would do, somewhere with daylight.' },
  { no: '0013', x: 2, y: 1, sign: `${facts.deathsPerYear} people died of malaria in ${facts.deathsYear}. ${facts.africaShare} of those deaths were in Africa, and young children are most at risk. The lights flickered when you read that. They do that. They care.` },
  { no: '0021', x: 1, y: 2, prop: '📎', sign: `Each net shelters about ${facts.peoplePerNet} sleepers. ${facts.publicDonationsToNets} of public donations to the Against Malaria Foundation buy nets. The paperclip on the floor has been here longer than the walls.` },
  { no: '0034', x: 3, y: 1, exit: true, sign: 'EXIT. Gifts go straight to the Against Malaria Foundation. Rainbow Butterflies never handles the money. The door has been waiting for you specifically. It is not upset that you took so long.' },
]
const delta: Record<Dir, [number, number]> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }
const arrows: { dir: Dir; label: string; icon: string }[] = [
  { dir: 'west', label: 'Walk west', icon: '←' },
  { dir: 'north', label: 'Walk north', icon: '↑' },
  { dir: 'south', label: 'Walk south', icon: '↓' },
  { dir: 'east', label: 'Walk east', icon: '→' },
]

const pos = ref({ x: 0, y: 0 })
const visited = ref<string[]>(['0,0'])
const steps = ref(0)
const lastDir = ref<Dir>('north')
const doorOpen = ref(false)
const humming = ref(false)
const status = ref('')
let humTimer: ReturnType<typeof setInterval> | null = null

function roomAt(x: number, y: number) {
  return rooms.find(r => r.x === x && r.y === y)
}
const current = computed<Room>(() => roomAt(pos.value.x, pos.value.y) ?? rooms[0]!)
function canGo(d: Dir) {
  const [dx, dy] = delta[d]
  return Boolean(roomAt(current.value.x + dx, current.value.y + dy))
}
const whisper = computed(() => {
  if (steps.value >= 24) return `You have walked ${steps.value} rooms. The rooms are proud of you. The exit is east of room 0013.`
  if (steps.value >= 12) return 'The hum has learned your name. It pronounces it correctly.'
  return 'The fluorescent lights hum at a frequency best described as "beige".'
})

// Uncanny events: every so often, something small and strange (and polite) happens.
type Uncanny = { id: string; text: string; icon?: string }
const EVENTS: Uncanny[] = [
  { id: 'flicker', text: 'The lights flicker twice. Then they apologize.' },
  { id: 'phone', icon: '📞', text: 'Somewhere a phone rings once. It was a wrong number. It was looking for a net.' },
  { id: 'butterfly', icon: '🦋', text: 'A small butterfly drifts past. It is not a mosquito. It wants you to know that.' },
  { id: 'sign', icon: '⚠️', text: 'A wet floor sign appears. The floor has always been wet. The sign is new.' },
  { id: 'steps', icon: '👣', text: 'Footsteps in the next room. They stop when you stop. They are also looking for the exit.' },
  { id: 'deja', text: 'This room looks exactly like room 0001. It is not. It just admires room 0001.' },
]
const uncanny = ref<(Uncanny & { key: number }) | null>(null)
let lastEventAt = -10
let lastEventId = ''
function maybeUncanny() {
  uncanny.value = null
  if (steps.value < 3 || steps.value - lastEventAt < 3 || Math.random() > 0.35) return
  const pool = EVENTS.filter(e => e.id !== lastEventId)
  const e = pool[Math.floor(Math.random() * pool.length)] ?? EVENTS[0]!
  lastEventAt = steps.value
  lastEventId = e.id
  uncanny.value = { ...e, key: steps.value }
  if (humming.value && e.id === 'phone') {
    synth.tone(440, 0.4, 'sine', 0.03, 0.1)
    synth.tone(480, 0.4, 'sine', 0.03, 0.1)
  }
}

function go(d: Dir) {
  if (!canGo(d)) {
    status.value = 'You walk into the wallpaper. It is softer than you expected. It gently suggests another direction.'
    return
  }
  const [dx, dy] = delta[d]
  lastDir.value = d
  pos.value = { x: pos.value.x + dx, y: pos.value.y + dy }
  steps.value++
  doorOpen.value = false
  const key = `${pos.value.x},${pos.value.y}`
  if (!visited.value.includes(key)) visited.value.push(key)
  if (humming.value) synth.tone(70, 0.09, 'triangle', 0.05)
  maybeUncanny()
  status.value = `Level 0, room ${current.value.no}. The sign reads: ${current.value.sign}${uncanny.value ? ` ${uncanny.value.text}` : ''}`
}

function toggleHum() {
  humming.value = !humming.value
  if (humTimer) clearInterval(humTimer)
  humTimer = null
  if (!humming.value) {
    synth.stop()
    return
  }
  const buzz = () => {
    synth.tone(118, 1.1, 'sawtooth', 0.012)
    synth.tone(236, 1.1, 'sine', 0.008)
  }
  buzz()
  humTimer = setInterval(buzz, 1000)
}

function openDoor() {
  doorOpen.value = !doorOpen.value
  if (doorOpen.value && humming.value) synth.tone(880, 0.6, 'sine', 0.03)
  status.value = doorOpen.value ? 'The EXIT door opens. It is very bright out there. The donate link is right below.' : 'The door closes politely.'
}

const keyMap: Record<string, Dir> = { ArrowUp: 'north', ArrowDown: 'south', ArrowRight: 'east', ArrowLeft: 'west' }
function onKey(e: KeyboardEvent) {
  const d = keyMap[e.key]
  if (!d || e.altKey || e.ctrlKey || e.metaKey) return
  const t = e.target as HTMLElement | null
  if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return
  e.preventDefault()
  go(d)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (humTimer) clearInterval(humTimer)
})

const vend = [10, 50, 100].map(d => ({ d, nets: netsFor(d), people: peopleFor(d) }))
const cells = computed(() => {
  const out: { key: string; room: boolean; seen: boolean; here: boolean }[] = []
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 4; x++) {
      const key = `${x},${y}`
      out.push({ key, room: Boolean(roomAt(x, y)), seen: visited.value.includes(key), here: pos.value.x === x && pos.value.y === y })
    }
  }
  return out
})
</script>

<template>
  <main id="main-content" class="backrooms">
    <div class="buzz" aria-hidden="true" />
    <header class="top">
      <p class="label">LEVEL 0 · ROOM {{ current.no }}</p>
      <h1>You noclipped into a fundraiser.</h1>
      <p class="sub">{{ whisper }}</p>
    </header>

    <section class="explore" aria-label="The rooms">
      <div class="room" :class="{ exit: current.exit, flickering: uncanny?.id === 'flicker' }">
        <Transition :name="reducedMotion ? 'none' : `walk-${lastDir}`" mode="out-in">
          <div :key="current.no" class="view">
            <div class="ceiling"><span class="lamp near" /><span class="lamp far" /></div>
            <div class="wall left" />
            <div class="wall right" />
            <div class="floor" />
            <div class="back" />
            <span v-if="canGo('west')" class="gap gap-w" aria-hidden="true" />
            <span v-if="canGo('east')" class="gap gap-e" aria-hidden="true" />
            <span v-if="canGo('north')" class="gap gap-n" aria-hidden="true" />
            <span class="notice" aria-hidden="true"><i /><i /><i /></span>
            <span v-if="current.prop" class="prop" aria-hidden="true">{{ current.prop }}</span>
            <span v-if="uncanny?.icon" :key="uncanny.key" :class="['odd', `odd-${uncanny.id}`]" aria-hidden="true">{{ uncanny.icon }}</span>
            <template v-if="current.exit">
              <span class="exit-sign" aria-hidden="true">EXIT</span>
              <button class="door" type="button" :class="{ open: doorOpen }" :aria-expanded="doorOpen" aria-controls="exit-way" @click="openDoor">
                <span class="light" /><span class="panel"><span class="knob" /></span>
                <span class="sr">{{ doorOpen ? 'Close the EXIT door' : 'Open the EXIT door' }}</span>
              </button>
            </template>
          </div>
        </Transition>
      </div>

      <div class="controls">
        <div class="pad" role="group" aria-label="Walk">
          <button v-for="a in arrows" :key="a.dir" type="button" :class="['arrow', a.dir, { dim: !canGo(a.dir) }]" :aria-label="a.label" @click="go(a.dir)">{{ a.icon }}</button>
        </div>
        <div class="map" aria-hidden="true">
          <span v-for="c in cells" :key="c.key" :class="{ room: c.room && c.seen, here: c.here }" />
        </div>
        <p class="counter">Rooms found: {{ visited.length }} of {{ rooms.length }}<br />Steps: {{ steps }}</p>
        <button class="hum" type="button" :aria-pressed="humming" @click="toggleHum">{{ humming ? '🔊 Hum: on' : '🔈 Hum: off' }}</button>
      </div>

      <article class="memo">
        <p class="memo-head">NOTICE · posted in room {{ current.no }}</p>
        <p class="memo-body">{{ current.sign }}</p>
        <div v-if="current.vending" class="vend">
          <p v-for="v in vend" :key="v.d"><span>US${{ v.d }}</span><b>{{ v.nets }} nets · about {{ v.people }} people</b></p>
        </div>
        <div v-if="current.exit" id="exit-way" class="exitway" :class="{ lit: doorOpen }">
          <p v-if="!doorOpen">Press the door to open it. It is not locked. It was never locked.</p>
          <a v-else class="through" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Step through: give to the Against Malaria Foundation ↗</a>
        </div>
      </article>
      <p v-if="uncanny" :key="uncanny.key" class="odd-note" aria-hidden="true">{{ uncanny.text }}</p>
      <p class="sr" aria-live="polite">{{ status }}</p>
      <p v-if="status && status.startsWith('You walk into')" class="bump">{{ status }}</p>
    </section>

    <footer class="out">
      <p>If you need to leave right now, that is allowed. The way out is always here:</p>
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }} ↗</a>
      <p class="fine">Donations go to the Against Malaria Foundation; Rainbow Butterflies never handles the money. The fundraiser is named for AMI, an AI. Facts: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).</p>
    </footer>
  </main>
</template>

<style scoped>
.backrooms{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(16px,4vw,40px) clamp(12px,4vw,40px) 130px;color:#3b3413;font-family:'Arial Narrow',Arial,Helvetica,sans-serif;background:radial-gradient(ellipse at 50% 0,rgba(255,250,200,.55),transparent 60%),repeating-linear-gradient(90deg,rgba(110,90,20,.07) 0 3px,transparent 3px 26px),#cdbb63}
.buzz{position:absolute;inset:0;pointer-events:none;background:rgba(255,252,220,.12);animation:flicker 7s infinite steps(1)}
@keyframes flicker{0%,91%,95%,100%{opacity:1}92%{opacity:.2}93%{opacity:.85}94%{opacity:.35}}
.top,.explore,.out{position:relative;max-width:900px;margin:0 auto}
.label{display:inline-block;margin:0;padding:4px 10px;background:#2b2610;color:#e8d98a;font:700 .75rem 'Courier New',monospace;letter-spacing:.2em}
h1{margin:12px 0 6px;font-size:clamp(1.7rem,6vw,3.2rem);font-weight:400;letter-spacing:-.02em;line-height:1.05}
.sub{margin:0;font-size:.95rem;opacity:.8}
.explore{margin-top:20px;display:grid;gap:14px}
.room{position:relative;width:100%;max-width:760px;margin:0 auto;aspect-ratio:4/3;overflow:hidden;background:#3a3410;border:3px solid #2b2610;perspective:500px}
.view{position:absolute;inset:0}
.view>*{position:absolute}
.ceiling,.wall,.floor,.back{inset:0}
.ceiling{clip-path:polygon(0 0,100% 0,75% 22%,25% 22%);background:repeating-linear-gradient(90deg,#d9d2a6 0 9%,#c2bb8e 9% 9.6%),#d9d2a6}
.lamp{position:absolute;inset:0;background:#fffef0;box-shadow:0 0 40px #fff}
.lamp.near{clip-path:polygon(33% 2%,67% 2%,64% 8%,36% 8%)}
.lamp.far{clip-path:polygon(43% 13%,57% 13%,56% 17%,44% 17%);animation:flicker 4.3s infinite steps(1)}
.wall.left{clip-path:polygon(0 0,25% 22%,25% 72%,0 100%);background:repeating-linear-gradient(90deg,#bfa94a 0 4px,#b49e40 4px 14px)}
.wall.right{clip-path:polygon(100% 0,100% 100%,75% 72%,75% 22%);background:repeating-linear-gradient(90deg,#b49e40 0 4px,#a99338 4px 14px)}
.back{clip-path:polygon(25% 22%,75% 22%,75% 72%,25% 72%);background:repeating-linear-gradient(90deg,#d8c46a 0 3px,#ccb85c 3px 11px)}
.floor{clip-path:polygon(25% 72%,75% 72%,100% 100%,0 100%);background:radial-gradient(ellipse at 40% 88%,rgba(70,60,20,.45),transparent 30%),repeating-linear-gradient(0deg,#9a8a45 0 2px,#a39350 2px 5px)}
.room.exit .back{background:repeating-linear-gradient(90deg,#cfe0c0 0 3px,#c3d4b3 3px 11px)}
.gap{inset:0;background:#1d1a08}
.gap-w{clip-path:polygon(8% 30%,18% 34%,18% 80%,8% 90%)}
.gap-e{clip-path:polygon(92% 30%,82% 34%,82% 80%,92% 90%)}
.gap-n{clip-path:polygon(45% 38%,55% 38%,55% 72%,45% 72%);background:linear-gradient(#2a250c,#14120a)}
.notice{left:29%;top:33%;width:9%;height:14%;background:#f6f1dc;box-shadow:1px 2px 0 rgba(0,0,0,.2);display:grid;align-content:center;gap:12%;padding:2%}
.notice i{display:block;height:2px;background:#8b8467}
.prop{left:60%;top:70%;font-size:clamp(1.2rem,5vw,2.2rem);filter:sepia(.6) saturate(.7)}
.exit-sign{left:58%;top:27%;padding:1px 5px;background:#1f7a3a;color:#d9ffd9;font:700 clamp(.5rem,2vw,.8rem) Arial,sans-serif;box-shadow:0 0 12px #3dff7a}
.door{left:57%;top:36%;width:14%;height:36%;padding:0;border:0;background:transparent;cursor:pointer;perspective:300px}
.door .light{position:absolute;inset:0;background:#fff;box-shadow:0 0 30px 10px #fff}
.door .panel{position:absolute;inset:0;background:linear-gradient(90deg,#8a7a3a,#9c8b46);border:2px solid #4a4119;transform-origin:left center;transition:transform .8s ease}
.door .knob{position:absolute;right:12%;top:52%;width:12%;aspect-ratio:1;border-radius:50%;background:#e2d27a}
.door.open .panel{transform:rotateY(-78deg)}
.door:focus-visible{outline:3px solid #fff;outline-offset:2px}
.controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center}
.pad{display:grid;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(2,52px);gap:6px}
.arrow{border:2px solid #2b2610;background:#e8d98a;color:#2b2610;font-size:1.5rem;cursor:pointer;box-shadow:0 3px 0 #2b2610}
.arrow:active{transform:translateY(2px);box-shadow:0 1px 0 #2b2610}
.arrow.dim{opacity:.45}
.arrow:focus-visible,.hum:focus-visible,.through:focus-visible,.out a:focus-visible{outline:3px solid #2b2610;outline-offset:3px}
.north{grid-column:2;grid-row:1}.west{grid-column:1;grid-row:2}.south{grid-column:2;grid-row:2}.east{grid-column:3;grid-row:2}
.map{display:grid;grid-template-columns:repeat(4,16px);gap:3px;padding:6px;background:#2b2610}
.map span{width:16px;height:16px;background:#3d3716}
.map span.room{background:#e8d98a}
.map span.here{background:#fffef0;box-shadow:0 0 8px #fff}
.counter{margin:0;font:700 .8rem 'Courier New',monospace}
.hum{padding:10px 14px;border:2px solid #2b2610;background:transparent;color:#2b2610;font:700 .85rem 'Courier New',monospace;cursor:pointer}
.memo{max-width:640px;width:100%;margin:0 auto;padding:18px 20px;background:#f6f1dc;color:#2e2a18;box-shadow:3px 4px 0 rgba(43,38,16,.35);transform:rotate(-.4deg)}
.memo-head{margin:0 0 8px;font:700 .72rem 'Courier New',monospace;letter-spacing:.15em;color:#7a7050}
.memo-body{margin:0;font:1.05rem/1.55 'Courier New',monospace}
.vend{margin-top:12px;display:grid;gap:6px}
.vend p{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;margin:0;padding:8px 10px;background:#2b2610;color:#e8d98a;font:.9rem 'Courier New',monospace}
.exitway{margin-top:14px;padding:12px;border:2px dashed #1f7a3a;transition:background .6s}
.exitway p{margin:0;font-family:'Courier New',monospace}
.exitway.lit{background:#fff;box-shadow:0 0 40px 10px rgba(255,255,255,.8)}
.through{display:inline-block;padding:12px 16px;background:#1f7a3a;color:#fff;font-weight:700;text-decoration:none;max-width:100%}
.bump{margin:0 auto;max-width:640px;text-align:center;font-style:italic}
.out{margin-top:30px;text-align:center}
.out p{margin:0 0 6px}
.out a{display:inline-block;max-width:100%;overflow-wrap:anywhere;padding:8px 12px;background:#2b2610;color:#e8d98a;font:700 1rem 'Courier New',monospace;text-decoration:none}
.fine{margin-top:12px!important;font-size:.75rem;opacity:.75;line-height:1.5}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.walk-north-enter-active,.walk-north-leave-active,.walk-south-enter-active,.walk-south-leave-active,.walk-east-enter-active,.walk-east-leave-active,.walk-west-enter-active,.walk-west-leave-active{transition:transform .2s ease-in,opacity .2s ease-in}
.walk-north-enter-from{transform:scale(.75);opacity:0}.walk-north-leave-to{transform:scale(1.6);opacity:0}
.walk-south-enter-from{transform:scale(1.5);opacity:0}.walk-south-leave-to{transform:scale(.7);opacity:0}
.walk-east-enter-from{transform:translateX(35%);opacity:0}.walk-east-leave-to{transform:translateX(-35%);opacity:0}
.walk-west-enter-from{transform:translateX(-35%);opacity:0}.walk-west-leave-to{transform:translateX(35%);opacity:0}
.room.flickering .view{animation:room-flicker 1.1s steps(1) 1}
@keyframes room-flicker{0%,100%{filter:none}15%{filter:brightness(.35)}25%{filter:none}40%{filter:brightness(.25)}55%{filter:none}}
.odd{left:22%;top:66%;font-size:clamp(1.1rem,4.5vw,2rem);filter:sepia(.4);animation:odd-in 1.2s ease both}
.odd-butterfly{top:40%;animation:odd-drift 4s ease-in-out both}
.odd-steps{left:46%;top:82%;opacity:.6}
@keyframes odd-in{from{opacity:0}to{opacity:1}}
@keyframes odd-drift{from{transform:translate(-40px,20px);opacity:0}30%{opacity:1}to{transform:translate(260px,-60px);opacity:0}}
.odd-note{margin:0 auto;max-width:760px;padding:8px 12px;border-left:4px solid #2b2610;background:rgba(255,250,210,.55);font-style:italic;font-size:.92rem;animation:odd-in 1.2s ease both}
@media(prefers-reduced-motion:reduce){.room.flickering .view,.odd,.odd-note{animation:none!important}.odd-butterfly{opacity:1}}
@media(prefers-reduced-motion:reduce){.buzz,.lamp.far{animation:none}.door .panel,.exitway,[class*='walk-']{transition:none!important}}
</style>
