<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Nature documentary: hushed narration over a dusk savanna. The visitor
// looks through binoculars (a spotlight) for a hidden Anopheles mosquito,
// three times, and the narrator explains why the evening matters.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const synth = useTinySynth()

const scene = ref<HTMLElement | null>(null)
const lens = ref({ x: 0.5, y: 0.5 })
const bug = ref({ x: 0.72, y: 0.62 })
const drift = ref({ x: 0, y: 0 })
const found = ref(0)
const line = ref(0)
const miss = ref('')
const done = computed(() => found.value >= 3)
let raf = 0
let t0 = 0

// The evening deepens with every sighting: the sky darkens, stars come out,
// and hut windows light up. Optional synth crickets for atmosphere.
const dusk = computed(() => Math.min(3, found.value) / 3)
const STARS = Array.from({ length: 22 }, (_, i) => ({ x: (i * 137) % 790 + 5, y: ((i * 53) % 150) + 12, r: 0.8 + ((i * 7) % 5) / 5, at: (i % 3) + 1 }))
const crickets = ref(false)
let chirpTimer: ReturnType<typeof setTimeout> | null = null
function chirp() {
  // One cricket chirp: a few quick, high pulses. Pitch drifts a little per cricket.
  const base = 3900 + Math.random() * 500
  const pulses = 3 + Math.floor(Math.random() * 2)
  for (let i = 0; i < pulses; i++) synth.tone(base, 0.025, 'sine', 0.012 + dusk.value * 0.01, i * 0.05)
  // More crickets join as the night deepens.
  if (dusk.value > 0.3 && Math.random() < dusk.value) {
    const b2 = 4400 + Math.random() * 300
    for (let i = 0; i < 3; i++) synth.tone(b2, 0.02, 'sine', 0.008, 0.33 + i * 0.045)
  }
  chirpTimer = setTimeout(chirp, 700 + Math.random() * 900 - dusk.value * 300)
}
function toggleCrickets() {
  crickets.value = !crickets.value
  if (chirpTimer) clearTimeout(chirpTimer)
  chirpTimer = null
  if (crickets.value) chirp()
}

const narration = [
  'Dusk. The savanna exhales. And somewhere in this fading light, the evening\'s most consequential animal is waking up.',
  'Remarkable. A female Anopheles mosquito. Barely the weight of a thought, and yet she carries the parasite that causes malaria.',
  'There she is again. She has no interest in the day. Her work begins at dusk and carries on until dawn, while the village sleeps.',
  'And once more. Patient. Persistent. Entirely unbothered by our admiration.',
]
const misses = [
  'That, I\'m afraid, is a blade of grass.',
  'A twig. Handsome, but a twig.',
  'Nothing. The mosquito, it seems, is elsewhere.',
  'Ah. Merely the wind.',
]
const subtitle = computed(() => miss.value || narration[Math.min(line.value, narration.length - 1)]!)

const bugPos = computed(() => ({ x: bug.value.x + drift.value.x, y: bug.value.y + drift.value.y }))
const lensStyle = computed(() => ({ '--lx': `${lens.value.x * 100}%`, '--ly': `${lens.value.y * 100}%` }))
const bugStyle = computed(() => ({ left: `${bugPos.value.x * 100}%`, top: `${bugPos.value.y * 100}%` }))
const near = computed(() => {
  const dx = bugPos.value.x - lens.value.x
  const dy = (bugPos.value.y - lens.value.y) * 0.6
  return Math.hypot(dx, dy) < 0.22
})

function clamp(v: number) { return Math.min(0.97, Math.max(0.03, v)) }

function placeBug() {
  let x = 0.5
  let y = 0.5
  for (let i = 0; i < 10; i++) {
    x = 0.08 + Math.random() * 0.84
    y = 0.18 + Math.random() * 0.62
    if (Math.hypot(x - lens.value.x, y - lens.value.y) > 0.3) break
  }
  bug.value = { x, y }
}

function onPointer(e: PointerEvent) {
  const el = scene.value
  if (!el || done.value) return
  const r = el.getBoundingClientRect()
  lens.value = { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }
}

function nudge(dx: number, dy: number) {
  if (done.value) return
  lens.value = { x: clamp(lens.value.x + dx), y: clamp(lens.value.y + dy) }
}

function onKey(e: KeyboardEvent) {
  const step = 0.05
  const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
  const d = map[e.key]
  if (d) { e.preventDefault(); nudge(d[0], d[1]) }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); markSighting() }
}

function hit() {
  const el = scene.value
  const r = el?.getBoundingClientRect()
  const w = r?.width ?? 600
  const h = r?.height ?? 400
  const dx = (bugPos.value.x - lens.value.x) * w
  const dy = (bugPos.value.y - lens.value.y) * h
  return Math.hypot(dx, dy) < Math.max(36, Math.min(w, h) * 0.13)
}

function markSighting() {
  if (done.value) return
  if (hit()) {
    found.value++
    line.value = found.value
    miss.value = ''
    if (!done.value) placeBug()
  } else {
    miss.value = misses[Math.floor(Math.random() * misses.length)]!
  }
}

function onSceneClick(e: MouseEvent) {
  if (done.value) return
  onPointer(e as PointerEvent)
  markSighting()
}

function loop(t: number) {
  if (!t0) t0 = t
  const s = (t - t0) / 1000
  drift.value = { x: Math.sin(s * 0.9) * 0.025, y: Math.cos(s * 1.3) * 0.02 }
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  placeBug()
  if (!reducedMotion.value) raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  if (chirpTimer) clearTimeout(chirpTimer)
})
</script>

<template>
  <main id="main-content" class="documentary">
    <div class="bar top" aria-hidden="true" />
    <header class="titlecard">
      <p class="series">Episode 7 · The Long Evening</p>
      <h1>The Smallest Hunter</h1>
      <p class="sub">A hushed field study, filmed between dusk and dawn</p>
    </header>

    <section class="field" aria-labelledby="field-title">
      <h2 id="field-title" class="visually-hidden">Binoculars: find the mosquito</h2>
      <p class="brief">Take the binoculars. Move them over the savanna and mark a sighting when you spot her. Find her three times. Quietly, please.</p>

      <div
        ref="scene" class="scene" :class="{ lit: done, near: near && !done }" :style="lensStyle"
        tabindex="0" role="group"
        aria-label="Savanna at dusk seen through binoculars. Arrow keys move the binoculars, Enter marks a sighting."
        @pointermove="onPointer" @click="onSceneClick" @keydown="onKey"
      >
        <svg class="land" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="doc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#2c2457" /><stop offset=".45" stop-color="#a24f5c" /><stop offset=".75" stop-color="#f0a35b" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill="url(#doc-sky)" />
          <rect class="night" width="800" height="450" fill="#0b0d24" :style="{ opacity: dusk * 0.62 }" />
          <g class="stars" fill="#fff8dc">
            <circle v-for="(st, i) in STARS" :key="i" :cx="st.x" :cy="st.y" :r="st.r" :style="{ opacity: found >= st.at ? 0.9 : 0 }" />
          </g>
          <circle class="sun" cx="560" :cy="270 + dusk * 40" r="54" fill="#ffd28a" :style="{ opacity: 0.9 - dusk * 0.55 }" />
          <path d="M0 300 Q200 270 400 295 T800 285 V450 H0Z" fill="#3b2a24" />
          <g fill="#1a1210">
            <path d="M90 300 v-60 M60 240 q30 -26 60 0 q20 -10 40 4 q-50 -2 -100 -4z" stroke="#1a1210" stroke-width="7" />
            <rect x="86" y="236" width="8" height="70" />
            <ellipse cx="96" cy="232" rx="70" ry="14" />
            <rect x="676" y="226" width="7" height="80" />
            <ellipse cx="680" cy="222" rx="60" ry="12" />
            <path d="M260 330 h70 v-30 l-35 -32 l-35 32z" />
            <path d="M350 336 h80 v-34 l-40 -36 l-40 36z" />
            <path d="M455 332 h60 v-26 l-30 -28 l-30 28z" />
            <path d="M0 360 Q120 330 240 352 T520 348 T800 350 V450 H0Z" />
          </g>
          <g fill="#ffcf73" opacity=".85">
            <rect x="287" y="312" width="9" height="11" /><rect x="383" y="316" width="10" height="12" />
            <rect class="win" x="480" y="314" width="8" height="10" :style="{ opacity: found >= 1 ? 1 : 0 }" />
            <rect class="win" x="309" y="314" width="8" height="10" :style="{ opacity: found >= 2 ? 1 : 0 }" />
            <rect class="win" x="401" y="318" width="9" height="11" :style="{ opacity: found >= 3 ? 1 : 0 }" />
          </g>
        </svg>
        <span v-if="!done" class="bug" :style="bugStyle" aria-hidden="true">🦟</span>
        <div class="dark" aria-hidden="true" />
        <div v-if="!done" class="rim" aria-hidden="true" />
      </div>

      <div v-if="!done" class="controls">
        <div class="dpad" role="group" aria-label="Move binoculars">
          <button type="button" class="up" aria-label="Look up" @click="nudge(0, -0.06)">▲</button>
          <button type="button" class="left" aria-label="Look left" @click="nudge(-0.06, 0)">◀</button>
          <button type="button" class="right" aria-label="Look right" @click="nudge(0.06, 0)">▶</button>
          <button type="button" class="down" aria-label="Look down" @click="nudge(0, 0.06)">▼</button>
        </div>
        <button type="button" class="mark" @click="markSighting">Mark sighting</button>
        <button type="button" class="mark quiet" :aria-pressed="crickets" @click="toggleCrickets">{{ crickets ? 'Crickets: on' : 'Crickets: off' }}</button>
        <p class="tally" aria-live="polite">Sightings: {{ found }} of 3<span v-if="near"> · something stirs</span></p>
      </div>

      <p class="subtitle" aria-live="polite"><span>NARRATOR:</span> {{ subtitle }}</p>
    </section>

    <section v-if="done" class="finale" aria-live="polite">
      <p class="subtitle"><span>NARRATOR:</span> And so the lights come up on the village. Each hut, each sleeper, each very small hunter.</p>
      <div class="cards">
        <p>She bites mostly between dusk and dawn. Which is why the most effective defence is astonishingly simple: a long-lasting insecticide-treated net, hung over a bed.</p>
        <p>Young children are most at risk. In {{ facts.deathsYear }} malaria caused an estimated {{ facts.casesPerYear }} cases and {{ facts.deathsPerYear }} deaths, {{ facts.africaShare }} of them in Africa.</p>
        <p>A net costs {{ facts.netCostLabel }} and shelters about {{ facts.peoplePerNet }} people. Tools like these prevented an estimated {{ facts.livesSavedByTools }} deaths in {{ facts.deathsYear }}.</p>
      </div>
      <p class="subtitle"><span>NARRATOR:</span> One can, of course, simply watch. Or one can help.</p>
      <button type="button" class="mark quiet finale-crickets" :aria-pressed="crickets" @click="toggleCrickets">{{ crickets ? 'Crickets: on' : 'Listen to the night (crickets)' }}</button>
      <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Fund a net through the AMI fundraiser ↗</a>
      <p class="addr">{{ fundraiserLabel }}</p>
    </section>

    <footer class="credits">
      <p>Donations go directly to the Against Malaria Foundation, where {{ facts.publicDonationsToNets }} of public donations buy nets. Rainbow Butterflies never handles the money. AMI, the fundraiser's namesake, is an AI and was not harmed in the making of this programme.</p>
      <p>Address: <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a> · Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).</p>
    </footer>
    <div class="bar bottom" aria-hidden="true" />
  </main>
</template>

<style scoped>
.documentary{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(56px,9vw,90px) clamp(14px,4vw,48px) 150px;background:radial-gradient(ellipse at 50% 0,#3a3b2a,#14160f 70%);color:#f2f0d8;font-family:'Gill Sans','Trebuchet MS',Calibri,sans-serif}
.bar{position:absolute;left:0;right:0;height:clamp(22px,5vw,46px);background:#000;z-index:3}
.bar.top{top:0}.bar.bottom{bottom:0}
.titlecard{text-align:center;margin:0 auto 22px;max-width:720px}
.series{margin:0;font-size:.72rem;letter-spacing:.4em;text-transform:uppercase;color:#c9c19a}
h1{margin:8px 0 4px;font-family:Georgia,serif;font-weight:400;font-size:clamp(2rem,7vw,3.8rem);letter-spacing:.04em}
.sub{margin:0;font-style:italic;color:#b8b394}
.field{max-width:900px;margin:0 auto}
.brief{margin:0 0 12px;text-align:center;color:#d9d4b2;font-size:.95rem}
.scene{position:relative;width:100%;aspect-ratio:16/9;min-height:220px;overflow:hidden;border-radius:6px;cursor:none;touch-action:pan-y;outline:none;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.scene:focus-visible{box-shadow:0 0 0 3px #ffd28a,0 20px 60px rgba(0,0,0,.6)}
.land{position:absolute;inset:0;width:100%;height:100%}
.bug{position:absolute;transform:translate(-50%,-50%);font-size:clamp(14px,3vw,22px);filter:drop-shadow(0 0 2px rgba(255,255,255,.5))}
.dark{position:absolute;inset:0;background:radial-gradient(circle clamp(56px,13vw,110px) at var(--lx) var(--ly),transparent 0 92%,rgba(4,5,8,.94) 100%);transition:opacity 1.6s ease}
.rim{position:absolute;left:var(--lx);top:var(--ly);width:clamp(112px,26vw,220px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:3px solid rgba(20,20,20,.9);box-shadow:inset 0 0 18px rgba(0,0,0,.8);pointer-events:none}
.rim::before,.rim::after{content:'';position:absolute;background:rgba(255,255,255,.18)}
.rim::before{left:50%;top:10%;bottom:10%;width:1px}
.rim::after{top:50%;left:10%;right:10%;height:1px}
.scene.near .rim{border-color:rgba(255,210,138,.8)}
.scene.lit{cursor:default}
.scene.lit .dark{opacity:0}
.controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px 22px;margin-top:14px}
.dpad{display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(3,40px);gap:2px}
.dpad button{border:1px solid #6b6750;background:#26281d;color:#f2f0d8;border-radius:6px;cursor:pointer}
.dpad .up{grid-column:2;grid-row:1}.dpad .left{grid-column:1;grid-row:2}.dpad .right{grid-column:3;grid-row:2}.dpad .down{grid-column:2;grid-row:3}
.mark{padding:12px 22px;border:1px solid #ffd28a;background:transparent;color:#ffd28a;font:600 .85rem 'Gill Sans','Trebuchet MS',sans-serif;letter-spacing:.2em;text-transform:uppercase;border-radius:999px;cursor:pointer}
.mark.quiet{border-color:#6b6750;color:#c9c19a;letter-spacing:.12em}
.finale-crickets{display:block;margin:18px auto 0}
.night,.stars circle,.sun,.win{transition:opacity 2.4s ease,cy 2.4s ease}
.tally{margin:0;color:#c9c19a;font-size:.85rem}
button:focus-visible,a:focus-visible{outline:3px solid #ffd28a;outline-offset:3px}
.subtitle{max-width:720px;margin:18px auto 0;padding:8px 14px;background:rgba(0,0,0,.65);text-align:center;font-size:clamp(.95rem,2.6vw,1.1rem);line-height:1.5;color:#fff;font-style:italic}
.subtitle span{font-style:normal;font-size:.7em;letter-spacing:.2em;color:#ffd28a}
.finale{max-width:820px;margin:26px auto 0;text-align:center;animation:fade 1.4s ease}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;margin-top:18px;text-align:left}
.cards p{margin:0;padding:16px;border-top:1px solid #c9c19a;background:rgba(242,240,216,.05);line-height:1.6;font-size:.92rem;color:#e7e3c4}
.give{display:inline-block;margin-top:22px;padding:14px 26px;border-radius:999px;background:#ffd28a;color:#1a1210;font-weight:700;letter-spacing:.06em;text-decoration:none}
.addr{margin:8px 0 0;font-family:'Courier New',monospace;font-size:.82rem;color:#c9c19a;word-break:break-all}
.credits{max-width:720px;margin:40px auto 0;text-align:center;font-size:.74rem;line-height:1.7;color:#a29e84}
.credits a{color:#ffd28a;word-break:break-all}
.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes fade{from{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.dark,.night,.stars circle,.sun,.win{transition:none}.finale{animation:none}}
</style>
