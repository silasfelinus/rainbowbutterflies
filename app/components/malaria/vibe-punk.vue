<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

// British punk zine: photocopied, ransom-note letters, safety pins, a wall
// you can slap stickers and spray tags on, and a POGO button with a riff.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const { tone, stop } = useTinySynth()

const TITLE = 'NO FUTURE FOR MOSQUITOES'
const FONTS = ['Impact, sans-serif', "'Times New Roman', serif", "'Courier New', monospace", "Georgia, serif", "'Arial Black', sans-serif", "'Comic Sans MS', cursive", 'fantasy', "'Trebuchet MS', sans-serif"]
const INKS = [['#fff', '#111'], ['#111', '#fff'], ['#e10600', '#fff'], ['#f2f2f2', '#e10600'], ['#ffeb3b', '#111'], ['#111', '#e10600']]
const letters = TITLE.split('').map((ch, i) => {
  const ink = INKS[(i * 5) % INKS.length] ?? ['#fff', '#111']
  return { ch, space: ch === ' ', font: FONTS[(i * 3) % FONTS.length] ?? 'Impact', bg: ink[0], fg: ink[1], rot: ((i * 37) % 17) - 8, size: 0.85 + ((i * 7) % 5) * 0.1 }
})

type Sticker = { id: number; x: number; y: number; text: string; rot: number; style: number }
type Dot = { x: number; y: number; r: number }
type Tag = { id: number; x: number; y: number; text: string; rot: number }
const STICKERS = ['ANARCHY IN THE NET', 'DIY OR DIE (MOSQUITOES DIE)', 'SKEETERS GO HOME', 'SLEEP IS RESISTANCE', 'MESH > MOSQUITOES', 'US$2 = 1 NET', 'BUZZ OFF', 'DUSK TILL DAWN NETS ON', 'PROTECT YOUR KIP', 'NETS NOT THREATS', 'NO BITES NO MASTERS', 'THIS WALL FUNDS NETS']
const TAGS = ['OI!', 'NETS!', 'SOD OFF SKEETERS', 'KIP SAFE', 'BZZ = NO']
const wall = ref<HTMLElement | null>(null)
const mode = ref<'sticker' | 'spray'>('sticker')
const stickers = ref<Sticker[]>([])
const dots = ref<Dot[]>([])
const tags = ref<Tag[]>([])
let id = 0
let spraying = false
let strokeDots = 0

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] as T
}
function spot(event: PointerEvent | MouseEvent) {
  const box = wall.value?.getBoundingClientRect()
  if (!box) return { x: 50, y: 50 }
  return { x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 }
}
function slap(x: number, y: number) {
  stickers.value = [...stickers.value, { id: id++, x, y, text: pick(STICKERS), rot: Math.random() * 40 - 20, style: Math.floor(Math.random() * 4) }].slice(-30)
  tone(90 + Math.random() * 40, 0.08, 'square', 0.05)
}
function tagAt(x: number, y: number) {
  tags.value = [...tags.value, { id: id++, x, y, text: pick(TAGS), rot: Math.random() * 24 - 12 }].slice(-12)
  tone(2400, 0.2, 'sawtooth', 0.012)
}
function sprayAt(x: number, y: number) {
  for (let i = 0; i < 4; i++) dots.value.push({ x: x + (Math.random() - 0.5) * 3, y: y + (Math.random() - 0.5) * 4, r: 0.4 + Math.random() * 1.1 })
  if (dots.value.length > 700) dots.value.splice(0, dots.value.length - 700)
  strokeDots++
}

function onDown(event: PointerEvent) {
  const p = spot(event)
  if (mode.value === 'sticker') return slap(p.x, p.y)
  spraying = true
  strokeDots = 0
  wall.value?.setPointerCapture(event.pointerId)
  sprayAt(p.x, p.y)
}
function onMove(event: PointerEvent) {
  if (!spraying) return
  const p = spot(event)
  sprayAt(p.x, p.y)
}
function onUp(event: PointerEvent) {
  if (!spraying) return
  spraying = false
  if (strokeDots < 3) {
    const p = spot(event)
    tagAt(p.x, p.y)
  }
}
// Keyboard (Enter/Space on the wall button) lands at a random spot.
function onClick(event: MouseEvent) {
  if (event.detail !== 0) return
  const x = 10 + Math.random() * 80
  const y = 10 + Math.random() * 80
  if (mode.value === 'sticker') slap(x, y)
  else tagAt(x, y)
}
// Fill the wall and it turns into a gig flyer: the payoff.
const coverage = computed(() => Math.min(100, Math.round(stickers.value.length * 7 + tags.value.length * 5 + dots.value.length * 0.12)))
const marks = computed(() => stickers.value.length + tags.value.length)
const gig = ref(false)
watch(coverage, (now) => {
  if (now < 100 || gig.value) return
  gig.value = true
  ;[82.41, 110, 123.47, 164.81].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.06, i * 0.16))
  tone(659, 0.8, 'square', 0.025, 0.7)
})
const gigNets = computed(() => Math.max(1, marks.value))
function scrub() {
  stickers.value = []
  dots.value = []
  tags.value = []
  gig.value = false
}

// POGO: three chords, two bars, everybody jump.
const pogoing = ref(false)
const up = ref(false)
const timers: ReturnType<typeof setTimeout>[] = []
const CHORDS = [82.41, 110, 123.47, 110] // E, A, B, A: one, four, five, four
function clearTimers() {
  timers.forEach(clearTimeout)
  timers.length = 0
}
function pogo() {
  if (pogoing.value) return stopPogo()
  pogoing.value = true
  const eighth = 60 / 168 / 2
  let step = 0
  for (let bar = 0; bar < 4; bar++) {
    const root = CHORDS[bar % CHORDS.length] ?? 82.41
    for (let e = 0; e < 8; e++) {
      const at = step * eighth
      const accent = e === 0 || e === 3 || e === 6
      tone(root, eighth * 0.9, 'sawtooth', accent ? 0.07 : 0.045, at)
      tone(root * 1.5, eighth * 0.9, 'sawtooth', accent ? 0.05 : 0.03, at)
      if (e % 2 === 0) tone(root * 4, 0.03, 'square', 0.02, at)
      if (e % 2 === 0 && !reducedMotion.value) {
        timers.push(setTimeout(() => (up.value = true), at * 1000))
        timers.push(setTimeout(() => (up.value = false), (at + eighth) * 1000))
      }
      step++
    }
  }
  timers.push(setTimeout(() => {
    pogoing.value = false
    up.value = false
    tone(82.41, 0.6, 'sawtooth', 0.08)
    tone(123.47, 0.6, 'sawtooth', 0.05)
  }, step * eighth * 1000))
}
function stopPogo() {
  clearTimers()
  stop()
  pogoing.value = false
  up.value = false
}
onBeforeUnmount(clearTimers)
</script>

<template>
  <main id="main-content" class="punk">
    <div class="zine" :class="{ up }">
      <header class="masthead">
        <span class="pin pin-a" aria-hidden="true">🧷</span>
        <p class="issue">ISSUE #1 · 0p · PHOTOCOPIED AT THE LIBRARY</p>
        <h1 :aria-label="TITLE">
          <span v-for="(l, i) in letters" :key="i" :class="['ltr', { gap: l.space }]" aria-hidden="true" :style="l.space ? undefined : { fontFamily: l.font, background: l.bg, color: l.fg, transform: `rotate(${l.rot}deg)`, fontSize: `${l.size}em` }">{{ l.ch }}</span>
        </h1>
      </header>

      <section class="rant torn">
        <span class="pin pin-b" aria-hidden="true">🧷</span>
        <p><strong>OI. YOU.</strong> Yeah, you, thumbing your phone like it owes you money. Listen up.</p>
        <p>Mosquitoes. Bloody mosquitoes. The ones carrying malaria bite between <mark>dusk and dawn</mark>, while you are having a kip. Cheeky little sods. They spread a parasite, and young kids get the worst of it.</p>
        <p>{{ facts.casesPerYear }} cases in {{ facts.deathsYear }}. {{ facts.deathsPerYear }} dead. {{ facts.africaShare }} of those deaths in Africa. That is not a statistic, mate, that is a scandal.</p>
        <p class="shout">A NET COSTS {{ facts.netCostLabel.toUpperCase() }}. LESS THAN A PINT. WAY LESS.</p>
        <p>{{ facts.publicDonationsToNets }} of public donations to the <strong>Against Malaria Foundation</strong> go on nets. The money goes straight to them. Rainbow Butterflies never touches the dosh. We are not the middleman. No suits skimming. Brilliant.</p>
      </section>

      <section class="wall-wrap" aria-labelledby="pk-wall">
        <h2 id="pk-wall" class="label">THE WALL <small>(it's council property. do it anyway.)</small></h2>
        <div class="tools" role="group" aria-label="Wall tools">
          <button type="button" :aria-pressed="mode === 'sticker'" @click="mode = 'sticker'">STICKERS</button>
          <button type="button" :aria-pressed="mode === 'spray'" @click="mode = 'spray'">SPRAY CAN</button>
          <button type="button" @click="scrub">SCRUB IT (grass)</button>
        </div>
        <div class="cover" aria-hidden="true"><span :style="{ width: `${coverage}%` }" /></div>
        <p class="cover-label">WALL COVERED: {{ coverage }}%<span v-if="coverage < 100"> · fill it and see what happens</span></p>
        <button
          ref="wall" type="button" class="wall" :class="mode"
          :aria-label="mode === 'sticker' ? 'Brick wall: slap a sticker on it' : 'Brick wall: spray a tag on it'"
          @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @click="onClick"
        >
          <svg class="paint" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <circle v-for="(d, i) in dots" :key="i" :cx="d.x" :cy="d.y" :r="d.r" />
          </svg>
          <span v-if="!stickers.length && !dots.length && !tags.length" class="hint" aria-hidden="true">TAP THE WALL. GO ON.</span>
          <span v-for="t in tags" :key="t.id" class="tag" aria-hidden="true" :style="{ left: `${t.x}%`, top: `${t.y}%`, transform: `translate(-50%,-50%) rotate(${t.rot}deg)` }">{{ t.text }}</span>
          <span v-for="s in stickers" :key="s.id" :class="['sticker', `s${s.style}`]" aria-hidden="true" :style="{ left: `${s.x}%`, top: `${s.y}%`, transform: `translate(-50%,-50%) rotate(${s.rot}deg)` }">{{ s.text }}</span>
          <span v-if="gig" class="flyer" aria-hidden="true">
            <span class="flyer-top">TONITE · DUSK TILL DAWN</span>
            <span class="flyer-band">THE BED NETS</span>
            <span class="flyer-sub">+ SUPPORT: YOU</span>
            <span class="flyer-foot">NO MOSQUITOES ADMITTED</span>
          </span>
        </button>
        <p v-if="gig" class="gig-note" aria-live="polite">
          WALL'S FULL. You made {{ marks }} marks on a wall nobody sleeps under. Put {{ gigNets }} nets over beds instead:
          about US${{ gigNets * facts.netCostUsd }}, roughly {{ peopleFor(gigNets * facts.netCostUsd) }} people kipping safe.
          ({{ netsFor(gigNets * facts.netCostUsd) }} nets, we did the maths so you don't have to.)
        </p>
      </section>

      <section class="pogo-box">
        <button type="button" class="pogo" :aria-pressed="pogoing" @click="pogo">{{ pogoing ? 'STOP THE RACKET' : 'POGO!' }}</button>
        <p>Three chords. Two bars. Everybody jump. <span v-if="reducedMotion">(Pogo in spirit. We respect your settings, oddly enough.)</span></p>
      </section>

      <section class="ticket torn">
        <span class="pin pin-c" aria-hidden="true">🧷</span>
        <p class="admit">ADMIT ONE NET ★ DOORS: DUSK ★ SUPPORT: YOU</p>
        <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">GIVE IT SOME →</a>
        <p class="url">{{ fundraiserLabel }}</p>
        <p class="small">Goes straight to the Against Malaria Foundation. The fundraiser's named after AMI, which is an AI, not a bloke. {{ facts.fundraiserNets }} nets so far. Do better than that. Sources: {{ facts.whoSource }}; AMF.</p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.punk{min-height:100dvh;overflow:hidden;padding:clamp(14px,4vw,40px) clamp(12px,4vw,40px) 120px;color:#111;font-family:'Courier New',Courier,monospace;background:repeating-radial-gradient(circle at 20% 30%,#0000 0 2px,#00000010 2px 3px),repeating-linear-gradient(97deg,#0000 0 6px,#0000000c 6px 7px),linear-gradient(#e9e9e4,#d6d6cf)}
.zine{max-width:820px;margin:0 auto;transition:transform .08s}
.zine.up{transform:translateY(-16px) rotate(-.6deg)}
.masthead{position:relative;padding:18px 10px 22px;background:#111;color:#fff;transform:rotate(-1deg);box-shadow:6px 6px 0 #e10600}
.issue{margin:0 0 10px;font-size:.7rem;letter-spacing:.15em}
h1{margin:0;display:flex;flex-wrap:wrap;gap:4px 3px;font-size:clamp(1.5rem,7vw,3.4rem);line-height:1}
.ltr{display:inline-block;padding:.08em .14em;border:2px solid #111;box-shadow:2px 2px 0 rgba(0,0,0,.4)}
.ltr.gap{width:.5em;border:0;box-shadow:none}
.pin{position:absolute;font-size:2rem;filter:grayscale(1) contrast(1.4)}
.pin-a{right:12px;top:-14px;transform:rotate(30deg)}.pin-b{left:-6px;top:-16px;transform:rotate(-40deg)}.pin-c{right:10px;top:-18px;transform:rotate(80deg)}
.torn{position:relative;padding:22px 18px;background:#fbfbf7;clip-path:polygon(0 3%,6% 0,14% 2%,22% 0,31% 3%,40% 1%,52% 3%,61% 0,73% 2%,84% 0,93% 3%,100% 1%,100% 97%,92% 100%,83% 97%,71% 100%,60% 98%,49% 100%,37% 97%,26% 100%,15% 98%,7% 100%,0 97%)}
.rant{margin-top:24px;transform:rotate(.7deg);font-size:clamp(.95rem,3.6vw,1.08rem);line-height:1.55}
.rant p{margin:0 0 12px}
mark{background:#e10600;color:#fff;padding:0 4px}
.shout{font-family:Impact,'Arial Black',sans-serif;font-size:clamp(1.3rem,6vw,2.2rem);line-height:1.05;color:#e10600;letter-spacing:.02em;transform:rotate(-2deg)}
.wall-wrap{margin-top:22px}
.label{margin:0;display:inline-block;padding:4px 10px;background:#e10600;color:#fff;font-family:Impact,sans-serif;font-size:1.5rem;letter-spacing:.06em;transform:rotate(-2deg)}
.label small{font-family:'Courier New',monospace;font-size:.7rem;letter-spacing:0}
.tools{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.tools button{padding:8px 12px;border:3px solid #111;background:#fff;font:inherit;font-weight:700;cursor:pointer}
.tools button[aria-pressed='true']{background:#111;color:#fff;box-shadow:3px 3px 0 #e10600}
.wall{position:relative;display:block;width:100%;height:clamp(300px,60vw,420px);padding:0;overflow:hidden;border:4px solid #111;cursor:crosshair;font:inherit;background:repeating-linear-gradient(0deg,#5c5c5c 0 2px,transparent 2px 34px),repeating-linear-gradient(90deg,#5c5c5c 0 2px,transparent 2px 68px),#8b8b86}
.wall.spray{touch-action:none}
.wall:focus-visible,.tools button:focus-visible,.pogo:focus-visible,.ticket a:focus-visible{outline:4px solid #e10600;outline-offset:3px}
.paint{position:absolute;inset:0;width:100%;height:100%;fill:#e10600;opacity:.88}
.hint{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-family:Impact,sans-serif;font-size:clamp(1.4rem,6vw,2.6rem);letter-spacing:.05em;opacity:.7}
.tag{position:absolute;font-family:'Brush Script MT','Segoe Script',cursive;font-size:clamp(1.6rem,7vw,2.8rem);font-weight:900;color:#111;text-shadow:0 0 4px #fff8;white-space:nowrap}
.sticker{position:absolute;max-width:46%;padding:6px 9px;font-weight:900;font-size:clamp(.65rem,2.6vw,.85rem);line-height:1.1;text-align:center;box-shadow:2px 3px 0 rgba(0,0,0,.45);animation:slap .18s ease-out}
.s0{background:#fff;color:#111;border:2px solid #111;font-family:'Courier New',monospace}
.s1{background:#e10600;color:#fff;font-family:Impact,sans-serif;letter-spacing:.04em}
.s2{background:#111;color:#fff;border:2px dashed #fff;font-family:'Times New Roman',serif}
.s3{background:#ffeb3b;color:#111;border-radius:50%;padding:14px 10px;font-family:'Arial Black',sans-serif}
.pogo-box{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:22px}
.pogo{padding:14px 28px;border:4px solid #111;background:#e10600;color:#fff;font-family:Impact,sans-serif;font-size:clamp(1.5rem,6vw,2.2rem);letter-spacing:.06em;cursor:pointer;box-shadow:6px 6px 0 #111;transform:rotate(-2deg)}
.pogo:active{transform:rotate(-2deg) translate(4px,4px);box-shadow:2px 2px 0 #111}
.pogo-box p{flex:1 1 200px;margin:0;font-weight:700}
.ticket{margin-top:24px;transform:rotate(-1deg);text-align:center;background:#fff}
.admit{margin:0 0 10px;font-size:.75rem;letter-spacing:.12em;border-bottom:2px dashed #111;padding-bottom:8px}
.ticket a{display:inline-block;padding:12px 22px;background:#111;color:#fff;font-family:Impact,sans-serif;font-size:clamp(1.6rem,7vw,2.6rem);letter-spacing:.04em;text-decoration:none;box-shadow:5px 5px 0 #e10600;transform:rotate(1.5deg)}
.url{margin:12px 0 0;font-weight:700;word-break:break-all}
.small{margin:10px 0 0;font-size:.72rem;line-height:1.5}
@keyframes slap{from{scale:1.6;opacity:0}to{scale:1;opacity:1}}
.cover{height:12px;margin:10px 0 2px;border:3px solid #111;background:#f2f2f2}
.cover span{display:block;height:100%;background:repeating-linear-gradient(45deg,#e10600 0 8px,#111 8px 16px);transition:width .3s}
.cover-label{margin:0 0 8px;font-family:'Courier New',monospace;font-size:.8rem;font-weight:700}
.flyer{position:absolute;left:50%;top:50%;z-index:3;display:grid;gap:4px;width:min(78%,340px);padding:16px 14px;background:#ffeb3b;color:#111;border:4px solid #111;box-shadow:8px 8px 0 #111;text-align:center;transform:translate(-50%,-50%) rotate(-4deg);animation:slap .4s cubic-bezier(.2,1.6,.4,1)}
@keyframes slap{from{transform:translate(-50%,-50%) rotate(-14deg) scale(1.4);opacity:0}to{transform:translate(-50%,-50%) rotate(-4deg) scale(1);opacity:1}}
.flyer-top,.flyer-foot{font-family:'Courier New',monospace;font-size:.75rem;font-weight:700;letter-spacing:.08em}
.flyer-band{font-family:Impact,sans-serif;font-size:clamp(1.8rem,8vw,2.8rem);line-height:1;background:#111;color:#ffeb3b;padding:4px 6px}
.flyer-sub{font-family:Impact,sans-serif;font-size:1.1rem;color:#e10600}
.gig-note{margin:10px 0 0;padding:10px 12px;background:#111;color:#fff;font-family:'Courier New',monospace;font-size:.88rem;line-height:1.5}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.zine.up{transform:none}}
</style>
