<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Heartstrings: one quiet, imagined night. Press and hold to lower a net over
// a sleeping child; the mosquito gives up, the stars come out. Dignified, warm.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

const DURATION = 3200
const progress = ref(0)
const holding = ref(false)
const done = computed(() => progress.value >= 1)
const percent = computed(() => Math.round(progress.value * 100))
let raf = 0
let last = 0

// Deterministic star field, so server and browser draw the same sky.
const stars = Array.from({ length: 34 }, (_, i) => ({
  key: i,
  left: (i * 37 + 11) % 100,
  top: (i * 53 + 7) % 46,
  size: 1 + (i % 3),
  delay: (i % 7) * 0.4,
}))
const windowStars = [
  { x: 38, y: 44 }, { x: 70, y: 38 }, { x: 88, y: 60 }, { x: 52, y: 72 }, { x: 80, y: 84 }, { x: 34, y: 86 },
]

// The mosquito drifts from the pillow to the window as the net comes down.
const mosquito = computed(() => {
  const p = progress.value
  if (done.value) return { x: 64, y: 58, s: 0.4 }
  return { x: 150 - p * 96, y: 148 - p * 30, s: 1 }
})

const buttonLabel = computed(() => {
  if (done.value) return 'Tucked in. Goodnight.'
  if (reducedMotion.value) return 'Lower the net'
  if (holding.value) return `Tucking in... ${percent.value}%`
  return progress.value > 0 ? `Keep holding (${percent.value}%)` : 'Press and hold to lower the net'
})

function step(t: number) {
  if (!holding.value) return
  if (last) progress.value = Math.min(1, progress.value + (t - last) / DURATION)
  last = t
  if (progress.value >= 1) {
    finish()
    return
  }
  raf = requestAnimationFrame(step)
}

function startHold() {
  if (done.value) return
  if (reducedMotion.value) {
    finish()
    return
  }
  holding.value = true
  last = 0
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(step)
}

function stopHold() {
  holding.value = false
  cancelAnimationFrame(raf)
  raf = 0
}

function finish() {
  if (progress.value >= 1 && !holding.value) return
  stopHold()
  progress.value = 1
  // A soft three-note goodnight.
  tone(392, 0.9, 'sine', 0.035)
  tone(494, 0.9, 'sine', 0.03, 0.35)
  tone(587, 1.4, 'sine', 0.03, 0.7)
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  const el = event.currentTarget as HTMLElement | null
  el?.setPointerCapture?.(event.pointerId)
  startHold()
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== ' ' && event.key !== 'Enter') return
  event.preventDefault()
  if (!event.repeat) startHold()
}

function onKeyUp(event: KeyboardEvent) {
  if (event.key !== ' ' && event.key !== 'Enter') return
  event.preventDefault()
  stopHold()
}

// Assistive tech sends a plain click with no pointer or key hold: just finish.
function onClick(event: MouseEvent) {
  if (event.detail === 0 && !done.value) {
    progress.value = 0.999
    finish()
  }
}

onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <main id="main-content" class="heartstrings" :class="{ done }">
    <div class="sky" aria-hidden="true">
      <span
        v-for="s in stars"
        :key="s.key"
        :style="{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.size}px`, height: `${s.size}px`, animationDelay: `${s.delay}s` }"
      />
    </div>

    <article class="story">
      <p class="label">An illustrative story · the family is imagined, the facts are real</p>
      <h1>One night</h1>
      <p class="line l1">Evening comes slowly here. The light goes orange, then violet, then gone.</p>
      <p class="line l2">A mother hums while she finishes the last small chores of the day. Her youngest has already lost the battle with sleep, one arm flung across the pillow like a tiny victory.</p>
      <p class="line l3">Outside, the air begins to hum too. The mosquitoes that carry malaria mostly bite between dusk and dawn, so the hours meant for rest are the riskiest ones. Young children are the most at risk of all.</p>
      <p class="line l4 turn">But tonight, there is a net.</p>
    </article>

    <figure class="scene">
      <svg viewBox="0 0 400 260" role="img" aria-label="A child asleep in bed under a mosquito net that lowers as you hold the button. A mosquito hovers outside.">
        <defs>
          <pattern id="hs-mesh" width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="M0 0L7 7M7 0L0 7" stroke="#f3e6c8" stroke-width=".6" opacity=".55" />
          </pattern>
          <clipPath id="hs-drop">
            <rect x="0" y="0" width="400" :height="34 + progress * 196" />
          </clipPath>
          <radialGradient id="hs-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stop-color="#ffd27a" stop-opacity=".45" />
            <stop offset="1" stop-color="#ffd27a" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="260" class="wall" />
        <rect x="22" y="26" width="84" height="74" rx="4" class="window" />
        <circle v-for="(w, i) in windowStars" :key="i" :cx="w.x" :cy="w.y" r="1.6" class="wstar" />
        <path d="M64 26V100M22 63H106" class="frame" />
        <circle cx="366" cy="200" r="46" fill="url(#hs-glow)" />
        <rect x="350" y="214" width="34" height="22" rx="2" class="table" />
        <rect x="362" y="196" width="10" height="18" rx="2" class="candle" />
        <path d="M367 182 Q372 190 367 196 Q362 190 367 182Z" class="flame" />
        <line x1="220" y1="0" x2="220" y2="26" class="string" />
        <circle cx="220" cy="28" r="4" class="hoop" />
        <rect x="60" y="204" width="290" height="30" rx="6" class="bed" />
        <rect x="64" y="234" width="8" height="18" class="bed" />
        <rect x="338" y="234" width="8" height="18" class="bed" />
        <rect x="64" y="194" width="282" height="14" rx="4" class="mattress" />
        <ellipse cx="104" cy="188" rx="30" ry="10" class="pillow" />
        <circle cx="112" cy="178" r="13" class="head" />
        <path d="M106 179q3 2 6 0" class="eye" />
        <path d="M118 198 Q150 170 205 174 Q285 170 344 192 L344 206 L118 206Z" class="blanket" />
        <path d="M138 178 q8 -14 20 -6" class="arm" />
        <g class="net" clip-path="url(#hs-drop)">
          <polygon points="204,30 236,30 352,232 58,232" class="net-fill" />
          <polygon points="204,30 236,30 352,232 58,232" fill="url(#hs-mesh)" />
          <path d="M204 30 L58 232 M236 30 L352 232" class="net-edge" />
        </g>
        <ellipse v-if="progress < 0.05" cx="220" cy="36" rx="18" ry="7" class="bunch" />
        <g class="zz" :class="{ show: done }">
          <text x="132" y="160">z</text><text x="142" y="148">z</text><text x="154" y="134">z</text>
        </g>
        <g class="mosquito" :class="{ gone: done }" :style="{ transform: `translate(${mosquito.x}px, ${mosquito.y}px) scale(${mosquito.s})` }">
          <g class="buzz" :class="{ still: !holding && progress === 0 }">
            <ellipse cx="0" cy="0" rx="6" ry="2" class="m-body" />
            <ellipse cx="-1" cy="-4" rx="4" ry="2" class="m-wing" />
            <ellipse cx="2" cy="-4" rx="4" ry="2" class="m-wing" />
            <path d="M-6 0 L-11 1 M-2 1 L-5 6 M1 1 L0 6 M4 1 L6 6" class="m-legs" />
          </g>
          <text x="8" y="-8" class="bzz">{{ progress > 0.7 ? '...hmph' : 'bzz' }}</text>
        </g>
      </svg>
    </figure>

    <div class="controls">
      <button
        class="hold"
        type="button"
        :disabled="done"
        :aria-describedby="'hs-hint'"
        @pointerdown="onPointerDown"
        @pointerup="stopHold"
        @pointercancel="stopHold"
        @lostpointercapture="stopHold"
        @keydown="onKeyDown"
        @keyup="onKeyUp"
        @blur="stopHold"
        @click="onClick"
        @contextmenu.prevent
      >
        <span class="fill" :style="{ transform: `scaleX(${progress})` }" aria-hidden="true" />
        <span class="hold-text">{{ buttonLabel }}</span>
      </button>
      <p id="hs-hint" class="hint">
        {{ reducedMotion ? 'One press is enough.' : 'Hold with a finger, the mouse, or the Space bar. Let go any time; it waits for you.' }}
      </p>
      <div class="bar" role="progressbar" aria-label="Net lowered" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="percent"><span :style="{ width: `${percent}%` }" /></div>
    </div>

    <section class="after" aria-live="polite">
      <template v-if="done">
        <p class="line">The mosquito tries every side, finds no way in, and drifts back out into the dark.</p>
        <p class="line">Above the roof the stars come out, the way they always do, over a child who gets to simply sleep.</p>
        <p class="gift">
          A long-lasting insecticide-treated net costs {{ facts.netCostLabel }} and covers about {{ facts.peoplePerNet }} people.
          You could be the reason another family has a night like this one.
        </p>
      </template>
    </section>

    <footer class="give-wrap">
      <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Give a net tonight</a>
      <p class="url">{{ fundraiserLabel }}</p>
      <p class="fine">
        Every gift goes directly to the Against Malaria Foundation; {{ facts.publicDonationsToNets }} of public donations to them buy nets.
        Rainbow Butterflies never handles the money. The fundraiser carries the name of AMI, an AI.
        Malaria caused an estimated {{ facts.deathsPerYear }} deaths in {{ facts.deathsYear }} ({{ facts.whoSource }}).
      </p>
    </footer>
  </main>
</template>

<style scoped>
.heartstrings{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(28px,7vw,72px) clamp(16px,5vw,48px) 140px;color:#ffe9c2;font-family:'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif;background:radial-gradient(ellipse at 50% 120%,#46507a 0,transparent 60%),linear-gradient(180deg,#0e1328,#1d2440 55%,#262f55)}
.sky{position:absolute;inset:0 0 auto 0;height:60%;pointer-events:none}
.sky span{position:absolute;border-radius:50%;background:#fff6dc;opacity:0;transition:opacity 2.4s ease}
.done .sky span{opacity:.9;animation:twinkle 3.2s ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:.9}50%{opacity:.3}}
.story,.scene,.controls,.after,.give-wrap{position:relative;max-width:640px;margin-left:auto;margin-right:auto}
.label{margin:0 0 18px;font-family:system-ui,sans-serif;font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:#a7a2c2}
h1{margin:0 0 20px;font-weight:400;font-style:italic;font-size:clamp(2.2rem,9vw,3.6rem);letter-spacing:.02em;color:#ffd98c;text-shadow:0 0 24px rgba(255,200,110,.35)}
.line{margin:0 0 16px;font-size:clamp(1.02rem,3.8vw,1.18rem);line-height:1.8;opacity:0;animation:fade 1.8s ease forwards}
.l1{animation-delay:.3s}.l2{animation-delay:1.6s}.l3{animation-delay:3s}.l4{animation-delay:4.6s}
.turn{font-style:italic;font-size:clamp(1.2rem,4.6vw,1.45rem);color:#ffd98c}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.scene{margin-top:18px;margin-bottom:0}
.scene svg{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,233,194,.12)}
.wall{fill:#151b36}
.window{fill:#0a0f24;stroke:#4b4f73;stroke-width:3}
.frame{stroke:#4b4f73;stroke-width:3}
.wstar{fill:#fff6dc;opacity:.25;transition:opacity 2s}
.done .wstar{opacity:1}
.table{fill:#3a2c3c}
.candle{fill:#f4e3c3}
.flame{fill:#ffcf6b;transform-origin:367px 196px;transform-box:view-box;animation:flicker 1.6s ease-in-out infinite}
@keyframes flicker{0%,100%{transform:scale(1) rotate(0)}40%{transform:scale(1.08,.94) rotate(-3deg)}70%{transform:scale(.95,1.06) rotate(2deg)}}
.string{stroke:#8a86a8;stroke-width:1}
.hoop{fill:none;stroke:#f3e6c8;stroke-width:1.5}
.bed{fill:#3e3152}
.mattress{fill:#e9dcc4}
.pillow{fill:#f6eedd}
.head{fill:#7a5440}
.eye{fill:none;stroke:#2b1c14;stroke-width:1.4;stroke-linecap:round}
.blanket{fill:#b5574b}
.arm{fill:none;stroke:#7a5440;stroke-width:6;stroke-linecap:round}
.net-fill{fill:#f3e6c8;opacity:.1}
.net-edge{stroke:#f3e6c8;stroke-width:1;opacity:.6}
.bunch{fill:#f3e6c8;opacity:.5}
.zz text{font-family:Georgia,serif;font-style:italic;font-size:12px;fill:#ffe9c2;opacity:0;transition:opacity 1.5s 1s}
.zz.show text{opacity:.85}
.mosquito{transition:transform .25s linear,opacity 2.4s ease}
.mosquito.gone{transition:transform 2.6s ease-in,opacity 2.4s ease .4s;opacity:0}
.buzz{animation:buzz .18s linear infinite}
.buzz.still{animation-duration:.6s}
@keyframes buzz{0%,100%{transform:translate(0,0)}25%{transform:translate(1.5px,-1px)}50%{transform:translate(-1px,1.5px)}75%{transform:translate(1px,1px)}}
.m-body{fill:#1a1a1a}
.m-wing{fill:#e8ecff;opacity:.55}
.m-legs{stroke:#1a1a1a;stroke-width:.8}
.bzz{font-family:Georgia,serif;font-style:italic;font-size:9px;fill:#cfc8ea}
.controls{margin-top:20px;text-align:center}
.hold{position:relative;overflow:hidden;width:min(100%,380px);padding:18px 20px;border:1px solid rgba(255,217,140,.6);border-radius:999px;background:rgba(255,217,140,.08);color:#ffe9c2;font:inherit;font-size:1.05rem;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
.hold:focus-visible,.give:focus-visible{outline:2px solid #ffd98c;outline-offset:4px}
.hold:disabled{cursor:default;border-color:rgba(255,217,140,.9)}
.fill{position:absolute;inset:0;transform-origin:left center;background:linear-gradient(90deg,rgba(255,200,110,.18),rgba(255,200,110,.38))}
.hold-text{position:relative}
.hint{margin:10px 0 0;font-size:.82rem;font-style:italic;color:#bdb6d8}
.bar{width:min(100%,380px);height:3px;margin:10px auto 0;background:rgba(255,233,194,.15);border-radius:2px}
.bar span{display:block;height:100%;background:#ffd98c;border-radius:2px}
.after{min-height:2em;margin-top:26px}
.gift{margin:6px 0 0;padding:18px 20px;border-left:2px solid #ffd98c;font-size:clamp(1.05rem,4vw,1.25rem);line-height:1.7;color:#ffd98c;opacity:0;animation:fade 2s ease 1.6s forwards}
.give-wrap{margin-top:30px;text-align:center}
.give{display:inline-block;padding:14px 30px;border-radius:999px;background:#ffd98c;color:#1d2440;font-size:1.1rem;font-style:italic;text-decoration:none;box-shadow:0 0 30px rgba(255,200,110,.35)}
.url{margin:10px 0 0;font-size:.82rem;color:#d8cfae;word-break:break-all}
.fine{margin:16px auto 0;max-width:520px;font-family:system-ui,sans-serif;font-size:.72rem;line-height:1.6;color:#a7a2c2}
@media(prefers-reduced-motion:reduce){
  .heartstrings *{animation:none!important;transition:none!important}
  .line,.gift{opacity:1}
  .done .sky span{opacity:.9}
}
</style>
