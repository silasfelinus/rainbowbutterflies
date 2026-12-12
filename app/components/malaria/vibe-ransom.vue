<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Dark humor (attempted): a cut-out-letter ransom note threatens a butterfly,
// then the kidnappers immediately fall apart, because we are not about that.
// The butterfly is never harmed. The swatter only ever finds mosquitoes.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const { tone } = useTinySynth()

// Sound only ever follows a click. The menace sting is three low notes,
// and then the nerve goes and it turns into a wobbly kazoo.
const soundOn = ref(false)
function sting() {
  if (!soundOn.value) return
  ;[110, 98, 82].forEach((f, i) => tone(f, 0.45, 'sawtooth', 0.07, i * 0.38))
  ;[523, 587, 523, 494, 523].forEach((f, i) => tone(f, 0.16, 'sawtooth', 0.035, 1.35 + i * 0.17))
}
function boop(f = 660) {
  if (soundOn.value) tone(f, 0.08, 'triangle', 0.05)
}

type Stage = 'threat' | 'crumble' | 'free'

const demand = 'DONATE OR THE BUTTERFLY GETS IT'
const letterStyles = [
  { font: 'Impact, fantasy', bg: '#fff3c4', ink: '#111', tilt: -6 },
  { font: "'Times New Roman', serif", bg: '#111', ink: '#fff', tilt: 4 },
  { font: "'Courier New', monospace", bg: '#ffd1dc', ink: '#7a0026', tilt: -3 },
  { font: "Georgia, serif", bg: '#d6f0ff', ink: '#06345a', tilt: 7 },
  { font: "'Comic Sans MS', cursive", bg: '#fff', ink: '#c2185b', tilt: -8 },
  { font: 'system-ui, sans-serif', bg: '#e3ffd6', ink: '#1b5e20', tilt: 2 },
] as const

const letters = computed(() =>
  [...demand].map((char, i) => ({ char, style: letterStyles[(i * 5 + 3) % letterStyles.length]! })),
)

const crumbleLines = [
  '...',
  'Okay.',
  'Okay, we cannot do it.',
  'Look at its little antennae.',
  'We were never going to. That is not who we are.',
  'Please donate anyway? We will put the swatter down.',
] as const

const stage = ref<Stage>('threat')
const secondsLeft = ref(10)
const linesShown = ref(0)
const donated = ref(false)
const petCount = ref(0)

let countdownTimer: ReturnType<typeof setInterval> | null = null
let lineTimer: ReturnType<typeof setInterval> | null = null

function clearTimers() {
  if (countdownTimer) clearInterval(countdownTimer)
  if (lineTimer) clearInterval(lineTimer)
  countdownTimer = null
  lineTimer = null
}

function crumble() {
  if (stage.value !== 'threat') return
  clearTimers()
  sting()
  stage.value = 'crumble'
  if (reducedMotion.value) {
    linesShown.value = crumbleLines.length
    return
  }
  linesShown.value = 1
  lineTimer = setInterval(() => {
    linesShown.value++
    if (linesShown.value >= crumbleLines.length && lineTimer) {
      clearInterval(lineTimer)
      lineTimer = null
    }
  }, 900)
}

function release() {
  clearTimers()
  boop(880)
  linesShown.value = crumbleLines.length
  stage.value = 'free'
}

function onDonateClick() {
  donated.value = true
  if (stage.value === 'threat') crumble()
}

function pet() {
  petCount.value++
  boop(990 + Math.min(petCount.value, 8) * 40)
}

// The negotiation: the reader names a price and the two kidnappers, who are
// clearly new at this, argue themselves into a cheaper and kinder deal.
type Offer = { dollars: number; tall: string; short: string }
const offers: Offer[] = [
  { dollars: 4, tall: 'Four dollars? That is barely a ransom.', short: 'It is two whole nets though. Take it, take it.' },
  { dollars: 20, tall: 'Twenty. Fine. We accept your terms.', short: 'We did not have terms. We had a flyswatter.' },
  { dollars: 50, tall: 'Fifty?! We would have taken four.', short: 'Do not tell them that. Say thank you.' },
  { dollars: 100, tall: 'A hundred. I need to sit down.', short: 'I am naming the butterfly after you.' },
]
const chosen = ref<Offer | null>(null)
function negotiate(offer: Offer) {
  chosen.value = offer
  boop(440 + offer.dollars * 2)
}

// The swatter's new and only job.
type Mosquito = { id: number; x: number; y: number; swatted: boolean }
const mosquitoes = ref<Mosquito[]>([])
let driftTimer: ReturnType<typeof setInterval> | null = null

// Mosquitoes wander unless the visitor asked for less motion; buttons stay
// focusable either way, so the keyboard can swat them too.
function drift() {
  for (const m of mosquitoes.value) {
    if (m.swatted) continue
    m.x = Math.min(90, Math.max(8, m.x + Math.round(Math.random() * 24 - 12)))
    m.y = Math.min(78, Math.max(10, m.y + Math.round(Math.random() * 20 - 10)))
  }
}
const swatted = computed(() => mosquitoes.value.filter((m) => m.swatted).length)
const swatDone = computed(() => mosquitoes.value.length > 0 && swatted.value === mosquitoes.value.length)

function startSwatting() {
  mosquitoes.value = Array.from({ length: 6 }, (_, i) => ({
    id: i,
    x: 8 + Math.round(Math.random() * 78),
    y: 10 + Math.round(Math.random() * 70),
    swatted: false,
  }))
  if (!reducedMotion.value) driftTimer = setInterval(drift, 800)
}

function swat(m: Mosquito) {
  m.swatted = true
  boop(330)
  if (swatDone.value && driftTimer) {
    clearInterval(driftTimer)
    driftTimer = null
  }
}

const nets = computed(() => netsFor(20))
const people = computed(() => peopleFor(20))

onMounted(() => {
  countdownTimer = setInterval(() => {
    secondsLeft.value--
    if (secondsLeft.value <= 0) crumble()
  }, 1000)
})

onBeforeUnmount(() => {
  clearTimers()
  if (driftTimer) clearInterval(driftTimer)
})
</script>

<template>
  <main id="main-content" class="ransom" :class="`stage-${stage}`">
    <div class="lamp" aria-hidden="true" />
    <button type="button" class="sound" :aria-pressed="soundOn" @click="soundOn = !soundOn">{{ soundOn ? '🔊 Sound on' : '🔈 Sound off' }}</button>

    <h1 class="note" :aria-label="stage === 'threat' ? demand : 'We cannot do it. Please donate anyway.'">
      <template v-if="stage === 'threat'">
        <span
          v-for="(l, i) in letters"
          :key="i"
          class="cut"
          :class="{ space: l.char === ' ' }"
          :style="{ fontFamily: l.style.font, background: l.style.bg, color: l.style.ink, '--tilt': `${l.style.tilt}deg`, animationDelay: `${i * 40}ms` }"
          aria-hidden="true"
        >{{ l.char }}</span>
      </template>
      <span v-else class="neat" aria-hidden="true">Sorry about the note. Please donate anyway.</span>
    </h1>

    <section class="scene" aria-label="The butterfly, perfectly safe">
      <div class="stage-floor">
        <span class="flower" aria-hidden="true">🌼</span>
        <button type="button" class="butterfly" :class="{ flying: stage === 'free' }" :aria-label="`Pet the butterfly (petted ${petCount} times)`" @click="pet">🦋</button>
        <svg class="swatter" :class="{ lowered: stage !== 'threat' }" viewBox="0 0 60 120" aria-hidden="true">
          <rect x="27" y="48" width="6" height="70" rx="3" fill="#c98a3a" />
          <rect x="6" y="4" width="48" height="48" rx="8" fill="#e8473c" />
          <path d="M14 4v48M22 4v48M30 4v48M38 4v48M46 4v48M6 12h48M6 20h48M6 28h48M6 36h48M6 44h48" stroke="#9e231b" stroke-width="1.5" />
        </svg>
        <span v-if="petCount > 0" class="hearts" aria-hidden="true">{{ '💗'.repeat(Math.min(petCount, 8)) }}</span>
      </div>
      <p v-if="stage === 'threat'" class="timer" aria-live="polite">You have <strong>{{ Math.max(secondsLeft, 0) }}</strong> seconds.</p>
    </section>

    <div v-if="stage === 'threat'" class="choices">
      <a class="pay" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer" @click="onDonateClick">Meet our demands</a>
      <button type="button" class="bluff" @click="crumble">Call our bluff</button>
    </div>

    <section v-else class="confession" aria-live="polite">
      <p v-for="(line, i) in crumbleLines.slice(0, linesShown)" :key="i" class="line">{{ line }}</p>

      <template v-if="linesShown >= crumbleLines.length">
        <p class="facts">
          Here is the real situation. Malaria is spread by mosquitoes that bite between dusk and dawn, and young children are most at risk.
          A bed net costs {{ facts.netCostLabel }} and protects about {{ facts.peoplePerNet }} people while they sleep.
          US$20 buys about {{ nets }} nets, enough for about {{ people }} people.
        </p>
        <div class="haggle" aria-labelledby="haggle-title">
          <p id="haggle-title" class="haggle-title">Negotiate with the kidnappers</p>
          <div class="offers">
            <button v-for="o in offers" :key="o.dollars" type="button" class="offer" :aria-pressed="chosen?.dollars === o.dollars" @click="negotiate(o)">Offer US${{ o.dollars }}</button>
          </div>
          <div v-if="chosen" class="banter" aria-live="polite">
            <p><span class="who">The tall one:</span> {{ chosen.tall }}</p>
            <p><span class="who">The short one:</span> {{ chosen.short }}</p>
            <p class="deal">US${{ chosen.dollars }} buys about {{ netsFor(chosen.dollars) }} nets, enough for about {{ peopleFor(chosen.dollars) }} people.</p>
          </div>
        </div>
        <p v-if="donated" class="thanks">You met our demands. The butterfly was never in danger, and now some kids are a bit safer too.</p>
        <div class="choices">
          <a class="pay" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer" @click="donated = true">Donate (no threats this time)</a>
          <button v-if="stage !== 'free'" type="button" class="bluff" @click="release">Let the butterfly go</button>
          <button v-else-if="mosquitoes.length === 0" type="button" class="bluff" @click="startSwatting">Point the swatter at mosquitoes</button>
        </div>
      </template>
    </section>

    <section v-if="mosquitoes.length" class="swat-zone" aria-label="Mosquito swatting">
      <button
        v-for="m in mosquitoes"
        :key="m.id"
        type="button"
        class="mosquito"
        :class="{ gone: m.swatted }"
        :style="{ left: `${m.x}%`, top: `${m.y}%` }"
        :disabled="m.swatted"
        :aria-label="m.swatted ? 'Swatted mosquito' : 'Swat this mosquito'"
        @click="swat(m)"
      >{{ m.swatted ? '💥' : '🦟' }}</button>
      <p class="swat-count" aria-live="polite">
        {{ swatDone ? 'All six. A net does this all night, every night, for years.' : `${swatted} of 6 mosquitoes swatted.` }}
      </p>
    </section>

    <footer class="fine">
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>
      <p>Every donation goes straight to the Against Malaria Foundation. Rainbow Butterflies never touches the money, and no butterflies were threatened in any real sense. The fundraiser is named for AMI, an AI.</p>
    </footer>
  </main>
</template>

<style scoped>
.ransom{position:relative;display:flex;flex-direction:column;align-items:center;gap:22px;min-height:100dvh;overflow:hidden;padding:64px 16px 130px;background:radial-gradient(ellipse at 50% 0%,#3a3226 0%,#16141a 60%,#0b0a0d 100%);color:#f5e6c8;font-family:Georgia,'Times New Roman',serif;text-align:center}
.lamp{position:absolute;top:-120px;left:50%;width:420px;max-width:100%;height:520px;transform:translateX(-50%);background:radial-gradient(ellipse at 50% 30%,rgba(255,226,150,.22),transparent 65%);pointer-events:none}
.note{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:min(640px,100%);margin:0;line-height:1}
.cut{display:inline-block;min-width:.8em;padding:4px 5px;font-size:clamp(1.3rem,6vw,2.4rem);font-weight:900;box-shadow:2px 3px 0 rgba(0,0,0,.45);transform:rotate(var(--tilt));animation:slap .35s cubic-bezier(.2,1.6,.4,1) both}
.cut.space{min-width:.6em;padding:0;background:transparent!important;box-shadow:none}
@keyframes slap{from{opacity:0;transform:scale(2.2) rotate(0)}to{opacity:1;transform:scale(1) rotate(var(--tilt))}}
.neat{font-family:'Brush Script MT','Segoe Script',cursive;font-size:clamp(1.4rem,5.5vw,2.2rem);font-weight:400;color:#ffe9b8}
.scene{display:grid;justify-items:center;gap:10px;width:100%}
.stage-floor{position:relative;width:min(320px,100%);height:150px}
.flower{position:absolute;left:50%;bottom:0;transform:translateX(-50%);font-size:3rem}
.butterfly{position:absolute;left:50%;bottom:52px;width:72px;height:72px;margin-left:-36px;border:0;border-radius:50%;background:transparent;font-size:3.2rem;cursor:pointer;animation:flutter 1.6s ease-in-out infinite}
.butterfly:focus-visible{outline:3px dashed #ffe9b8;outline-offset:4px}
.butterfly.flying{animation:freedom 5s ease-in-out infinite}
@keyframes flutter{0%,100%{transform:translateY(0) scaleX(1)}50%{transform:translateY(-6px) scaleX(.8)}}
@keyframes freedom{0%,100%{transform:translate(0,0)}25%{transform:translate(-90px,-40px) scaleX(.8)}50%{transform:translate(0,-70px)}75%{transform:translate(90px,-30px) scaleX(.8)}}
.swatter{position:absolute;right:4%;top:0;width:44px;height:88px;transform-origin:bottom left;transform:rotate(-25deg);animation:menace 1.2s ease-in-out infinite;filter:grayscale(.2)}
.swatter.lowered{animation:none;transform:rotate(80deg) translate(40px,10px);opacity:.55;transition:transform 1.2s ease,opacity 1.2s ease}
@keyframes menace{0%,100%{transform:rotate(-25deg)}50%{transform:rotate(-15deg)}}
.hearts{position:absolute;left:0;right:0;top:-6px;font-size:1.1rem;letter-spacing:2px}
.sound{position:absolute;top:10px;right:10px;z-index:2;min-height:40px;padding:0 12px;border:1px solid rgba(255,233,184,.4);border-radius:6px;background:rgba(0,0,0,.35);color:#ffe9b8;font:inherit;font-size:.8rem;cursor:pointer}
.sound:focus-visible{outline:2px solid #fff;outline-offset:2px}
.haggle{margin-top:6px;padding:14px;border:2px dashed rgba(255,233,184,.4);border-radius:8px;text-align:left}
.haggle-title{margin:0 0 8px;font-weight:800;color:#ffe9b8}
.offers{display:flex;flex-wrap:wrap;gap:8px}
.offer{min-height:44px;padding:0 14px;border:2px solid #ffe9b8;border-radius:6px;background:transparent;color:#ffe9b8;font:inherit;font-weight:700;cursor:pointer}
.offer[aria-pressed='true']{background:#ffe9b8;color:#1a140c}
.offer:focus-visible{outline:3px solid #fff;outline-offset:2px}
.banter{display:grid;gap:4px;margin-top:10px;animation:fade .5s ease both}
.banter p{margin:0;line-height:1.45}
.who{font-family:'Courier New',monospace;font-size:.82rem;color:#ffb3b3}
.deal{margin-top:6px!important;color:#b8ffcf;font-weight:700}
.timer{margin:0;font-family:'Courier New',monospace;font-size:1rem;color:#ffb3b3}
.timer strong{font-size:1.4rem;color:#ff6b6b}
.choices{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.pay,.bluff{display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:6px;font:inherit;font-weight:800;text-decoration:none;cursor:pointer}
.pay{background:#ffe9b8;color:#1a140c;border:2px solid #ffe9b8;box-shadow:3px 4px 0 #000}
.bluff{background:transparent;color:#ffe9b8;border:2px dashed #ffe9b8}
.pay:focus-visible,.bluff:focus-visible{outline:3px solid #fff;outline-offset:3px}
.confession{display:grid;gap:8px;max-width:min(560px,100%)}
.line{margin:0;font-size:clamp(1rem,3.8vw,1.25rem);font-style:italic;animation:fade .6s ease both}
.facts{margin:10px 0 0;padding:14px;border:1px solid rgba(255,233,184,.35);border-radius:8px;background:rgba(255,233,184,.06);font-style:normal;font-size:.95rem;line-height:1.55;text-align:left;animation:fade .6s ease both}
.thanks{margin:0;color:#b8ffcf;font-weight:700}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.swat-zone{position:relative;width:min(420px,100%);height:220px;border:2px solid rgba(255,233,184,.35);border-radius:12px;background:rgba(0,0,0,.25)}
.mosquito{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;transition:left .8s linear,top .8s linear;border:0;border-radius:50%;background:transparent;font-size:1.6rem;cursor:crosshair;animation:buzz .5s ease-in-out infinite alternate}
.mosquito.gone{animation:none;cursor:default}
.mosquito:focus-visible{outline:2px solid #ffe9b8}
@keyframes buzz{from{transform:translate(-3px,1px)}to{transform:translate(3px,-2px)}}
.swat-count{position:absolute;left:8px;right:8px;bottom:6px;margin:0;font-family:'Courier New',monospace;font-size:.8rem}
.fine{display:grid;gap:6px;max-width:min(520px,100%);font-size:.75rem;line-height:1.5;color:rgba(245,230,200,.7)}
.fine a{color:#ffe9b8;word-break:break-all}
.fine p{margin:0}
@media (prefers-reduced-motion: reduce){
  .ransom *{animation:none!important;transition:none!important}
}
</style>
