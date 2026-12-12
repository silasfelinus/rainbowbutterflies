<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Kawaii anime explosion: Netto-chan (a round bed net with a bow) versus
// Buzz-kun (a tiny grumpy mosquito). Every tap sparkles. POWER UP transforms.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor } = useMalariaPitch()
const { tone } = useTinySynth()

type Particle = { id: number; x: number; y: number; char: string; color: string; dx: number; dy: number; rot: number; born: number }
const particles = ref<Particle[]>([])
const MAX_PARTICLES = 48
const CHARS = ['✦', '★', '♡', '✿', '✧', '💖', '🌸', '⭐', '♪']
const COLORS = ['#ff5fc8', '#ffb3e6', '#7fd0ff', '#b48cff', '#ffe066', '#7ff0c8']
let nextId = 0
let sweep: ReturnType<typeof setInterval> | null = null
const timers: ReturnType<typeof setTimeout>[] = []
const root = ref<HTMLElement | null>(null)

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] as T
}

function burst(x: number, y: number, count: number) {
  const n = reducedMotion.value ? Math.min(3, count) : count
  const now = Date.now()
  const fresh: Particle[] = []
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 * i) / n + Math.random() * 0.6
    const dist = 50 + Math.random() * 90
    fresh.push({ id: nextId++, x, y, char: pick(CHARS), color: pick(COLORS), dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, rot: Math.random() * 360 - 180, born: now })
  }
  particles.value = [...particles.value, ...fresh].slice(-MAX_PARTICLES)
}

function onPointer(event: PointerEvent) {
  const box = root.value?.getBoundingClientRect()
  if (!box) return
  burst(event.clientX - box.left, event.clientY - box.top, 8)
}

const LINES = [
  'Konnichi-whee! I am Netto-chan, guardian of naps! ♡',
  'Buzz-kun bites from dusk to dawn... but NOT through my mesh, desu-yo!',
  `One of me costs ${facts.netCostLabel}! So affordable, so fluffy!`,
  `I hug about ${facts.peoplePerNet} sleepy friends a night, on average! Squish!`,
  `In ${facts.deathsYear} malaria caused ${facts.casesPerYear} cases. Netto-chan is VERY serious about this. (Serious face!)`,
  'Little kids are most at risk, so I tuck them in extra tight! Mesh Hug Barrier, ACTIVATE!',
  `${facts.publicDonationsToNets} of public donations to the Against Malaria Foundation buy friends like me! Kyaa!`,
]
const lineIndex = ref(0)
const line = computed(() => LINES[lineIndex.value % LINES.length] ?? '')
const buzzLines = ['Hmph! Bzz!', 'Stupid sparkles... bzz.', 'I am NOT cute! BZZ!', 'Why is she so FLUFFY?!']
const buzzIndex = ref(0)

function talk() {
  lineIndex.value++
  tone(880 + (lineIndex.value % 4) * 120, 0.08, 'sine', 0.05)
  tone(1320, 0.08, 'sine', 0.04, 0.07)
}
function poke() {
  buzzIndex.value++
  tone(220, 0.12, 'sawtooth', 0.03)
}

// KAWAII POWER meter and the transformation sequence.
const power = ref(0)
const phase = ref<'idle' | 'transforming' | 'ultra'>('idle')
const powerLabel = computed(() => (power.value >= 100 ? 'MAXIMUM KIRA-KIRA!!' : `${power.value}%`))

function later(fn: () => void, ms: number) {
  timers.push(setTimeout(fn, ms))
}

function powerUp() {
  if (phase.value !== 'idle') return
  power.value = Math.min(100, power.value + 20)
  tone(440 + power.value * 8, 0.12, 'triangle', 0.06)
  const box = root.value?.getBoundingClientRect()
  if (box) burst(box.width / 2, Math.min(box.height, 520) * 0.55, 10)
  if (power.value < 100) return
  phase.value = 'transforming'
  ;[523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, 'square', 0.04, i * 0.11))
  const delay = reducedMotion.value ? 0 : 2200
  later(() => {
    phase.value = 'ultra'
    tone(1568, 0.4, 'sine', 0.05)
  }, delay)
}

// ULTRA form mini-game: Buzz-kun's cousins hover over six sleepy friends.
// Tap a star over each one to bonk the mosquito away and tuck the friend in.
const FRIENDS = ['Momo', 'Kiki', 'Pip', 'Nana', 'Taro', 'Lulu']
const tucked = ref<boolean[]>(FRIENDS.map(() => false))
const tuckedCount = computed(() => tucked.value.filter(Boolean).length)
const allTucked = computed(() => tuckedCount.value === FRIENDS.length)
const dollarsForAll = FRIENDS.length * facts.netCostUsd

function starTap(i: number, event: MouseEvent) {
  if (tucked.value[i]) return
  tucked.value = tucked.value.map((v, j) => (j === i ? true : v))
  tone(1047 + tuckedCount.value * 110, 0.12, 'triangle', 0.05)
  tone(1568, 0.1, 'sine', 0.03, 0.08)
  const box = root.value?.getBoundingClientRect()
  const target = event.currentTarget as HTMLElement | null
  if (box && target) {
    const b = target.getBoundingClientRect()
    burst(b.left + b.width / 2 - box.left, b.top + b.height / 2 - box.top, 8)
  }
  if (allTucked.value) [784, 988, 1175, 1568].forEach((f, k) => tone(f, 0.3, 'sine', 0.045, 0.2 + k * 0.14))
}

function reset() {
  power.value = 0
  phase.value = 'idle'
  lineIndex.value = 0
  tucked.value = FRIENDS.map(() => false)
}

const sparkles = Array.from({ length: 14 }, (_, i) => ({ left: `${(i * 37) % 96}%`, top: `${(i * 53) % 90}%`, delay: `${(i % 7) * 0.4}s`, char: CHARS[i % 4] ?? '✦' }))

onMounted(() => {
  sweep = setInterval(() => {
    const cutoff = Date.now() - 1100
    if (particles.value.some(p => p.born < cutoff)) particles.value = particles.value.filter(p => p.born >= cutoff)
  }, 300)
})
onBeforeUnmount(() => {
  if (sweep) clearInterval(sweep)
  timers.forEach(clearTimeout)
})
</script>

<template>
  <main id="main-content" ref="root" class="kawaii" :class="phase" @pointerdown="onPointer">
    <div class="speed" aria-hidden="true" />
    <span v-for="(s, i) in sparkles" :key="i" class="twinkle" :style="{ left: s.left, top: s.top, animationDelay: s.delay }" aria-hidden="true">{{ s.char }}</span>

    <header class="title">
      <p class="ep">✿ Episode ♡♡ ✿ The Night Has Sparkles ✿</p>
      <h1><span>Magical</span> <span>Mesh</span> <span>Girl</span><br /><b>NETTO-CHAN!!</b></h1>
    </header>

    <section class="stage" aria-label="Netto-chan and Buzz-kun">
      <div class="rays" aria-hidden="true" />
      <button class="netto" type="button" aria-label="Talk to Netto-chan" @click="talk">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <pattern id="kw-mesh" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0H12M0 0V12" stroke="#ffd1ee" stroke-width="2" />
            </pattern>
          </defs>
          <path d="M30 175 Q20 60 100 40 Q180 60 170 175 Z" fill="#fff" stroke="#ff7fc9" stroke-width="5" />
          <path d="M30 175 Q20 60 100 40 Q180 60 170 175 Z" fill="url(#kw-mesh)" />
          <path d="M30 175 Q100 190 170 175" fill="none" stroke="#ff7fc9" stroke-width="5" stroke-linecap="round" />
          <g fill="#ff5fb8"><path d="M100 40 L70 18 L74 52 Z" /><path d="M100 40 L130 18 L126 52 Z" /><circle cx="100" cy="40" r="9" /></g>
          <ellipse cx="75" cy="112" rx="13" ry="17" fill="#3a2350" /><ellipse cx="125" cy="112" rx="13" ry="17" fill="#3a2350" />
          <circle cx="79" cy="105" r="5" fill="#fff" /><circle cx="129" cy="105" r="5" fill="#fff" /><circle cx="71" cy="118" r="2.5" fill="#fff" /><circle cx="121" cy="118" r="2.5" fill="#fff" />
          <ellipse cx="58" cy="138" rx="11" ry="6" fill="#ffadd8" /><ellipse cx="142" cy="138" rx="11" ry="6" fill="#ffadd8" />
          <path d="M88 136 Q100 150 112 136" fill="none" stroke="#3a2350" stroke-width="4" stroke-linecap="round" />
        </svg>
      </button>
      <p class="bubble" aria-live="polite">{{ phase === 'ultra' ? 'ULTRA NETTO FORM! Buzz-kun has been bonked to another prefecture! ✧' : line }}</p>
      <button class="buzz" type="button" aria-label="Poke Buzz-kun the grumpy mosquito" @click="poke">
        <svg viewBox="0 0 120 100" aria-hidden="true">
          <g class="wings"><ellipse cx="48" cy="28" rx="20" ry="11" fill="#d9f3ff" stroke="#7fb6d6" stroke-width="2" /><ellipse cx="72" cy="28" rx="20" ry="11" fill="#d9f3ff" stroke="#7fb6d6" stroke-width="2" /></g>
          <path d="M40 62 L26 88 M55 66 L50 92 M70 66 L76 92 M82 60 L98 86" stroke="#4b3b5c" stroke-width="3" stroke-linecap="round" />
          <ellipse cx="62" cy="54" rx="26" ry="16" fill="#8a7a9b" /><circle cx="36" cy="46" r="15" fill="#9d8db0" />
          <path d="M22 50 L4 58" stroke="#4b3b5c" stroke-width="3" stroke-linecap="round" />
          <path d="M28 36 L38 41 M40 36 L46 40" stroke="#2a1f35" stroke-width="3" stroke-linecap="round" />
          <circle cx="33" cy="45" r="3" fill="#2a1f35" /><circle cx="43" cy="45" r="3" fill="#2a1f35" />
        </svg>
        <span class="buzz-says">{{ buzzLines[buzzIndex % buzzLines.length] }}</span>
      </button>
    </section>

    <section class="power" aria-labelledby="kw-power">
      <h2 id="kw-power">KAWAII POWER ☆</h2>
      <div class="meter" role="progressbar" aria-label="Kawaii power" :aria-valuenow="power" aria-valuemin="0" aria-valuemax="100">
        <div class="fill" :style="{ width: `${power}%` }" />
        <span>{{ powerLabel }}</span>
      </div>
      <button v-if="phase !== 'ultra'" class="pow" type="button" :disabled="phase === 'transforming'" @click="powerUp">
        {{ phase === 'transforming' ? 'TRANSFORMING... ✧✧✧' : 'Power up! ♡' }}
      </button>
      <button v-else class="pow again" type="button" @click="reset">Again again!! ♪</button>
    </section>

    <section v-if="phase === 'ultra'" class="tuck" aria-labelledby="kw-tuck">
      <h2 id="kw-tuck">✧ Star Tap Bedtime! ✧</h2>
      <p class="tuck-help">Buzz-kun's cousins are hovering! Tap the star over each sleepy friend to bonk the mosquito away and tuck them in. ♡</p>
      <ul class="beds">
        <li v-for="(name, i) in FRIENDS" :key="name" :class="{ safe: tucked[i] }">
          <button type="button" class="star" :disabled="tucked[i]" :aria-label="tucked[i] ? `${name} is tucked in` : `Tap the star to protect ${name}`" @click="starTap(i, $event)">
            <span aria-hidden="true">{{ tucked[i] ? '💤' : '⭐' }}</span>
          </button>
          <span v-if="!tucked[i]" class="skeeter" aria-hidden="true">🦟</span>
          <span class="friend" aria-hidden="true">{{ tucked[i] ? '😴' : '😟' }}</span>
          <span class="name">{{ name }}</span>
        </li>
      </ul>
      <p class="tuck-count" aria-live="polite">
        <template v-if="allTucked">All {{ FRIENDS.length }} friends tucked in! In real life that is {{ netsFor(dollarsForAll) }} nets for about US${{ dollarsForAll }}. Sugoi!! ✧</template>
        <template v-else>{{ tuckedCount }} of {{ FRIENDS.length }} friends tucked in</template>
      </p>
    </section>

    <section class="give" :class="{ glow: phase === 'ultra' }">
      <p class="give-head">✧ Kawaii Donation Portal ✧</p>
      <p>Every sparkle you send goes straight to the <strong>Against Malaria Foundation</strong>, who buy real nets! Rainbow Butterflies never touches the money, pinky promise ♡</p>
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Send nets! Nya-hoo! ♡</a>
      <p class="url">→ {{ fundraiserLabel }} ←</p>
      <p class="tiny">AMI, the fundraiser's namesake, is an AI (a very sparkly one). {{ facts.fundraiserNets }} nets funded so far! Netto-chan is a cartoon. Facts: {{ facts.whoSource }}; Against Malaria Foundation.</p>
    </section>

    <div class="flash" aria-hidden="true" />
    <span v-for="p in particles" :key="p.id" class="particle" aria-hidden="true" :style="{ left: `${p.x}px`, top: `${p.y}px`, color: p.color, '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': `${p.rot}deg` }">{{ p.char }}</span>
  </main>
</template>

<style scoped>
.kawaii{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(16px,4vw,40px) clamp(14px,4vw,40px) 120px;background:linear-gradient(160deg,#ffe3f4 0%,#ffd0ec 35%,#d4ecff 70%,#c3e6ff 100%);color:#5a2a6e;font-family:'Comic Sans MS','Chalkboard SE','Trebuchet MS',system-ui,sans-serif;user-select:none;-webkit-tap-highlight-color:transparent}
.speed{position:absolute;inset:-50%;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.55) 0 2deg,transparent 2deg 9deg);opacity:.45;animation:spin 40s linear infinite;pointer-events:none}
.twinkle{position:absolute;font-size:clamp(14px,3vw,24px);color:#fff;text-shadow:0 0 8px #ff8fd8;animation:twinkle 2.4s ease-in-out infinite;pointer-events:none}
.title,.stage,.power,.give{position:relative;max-width:760px;margin:0 auto}
.ep{margin:0;text-align:center;font-size:.8rem;font-weight:700;letter-spacing:.08em;color:#c0479b}
h1{margin:6px 0 0;text-align:center;font-size:clamp(1.6rem,6vw,3rem);line-height:1;font-family:'Arial Rounded MT Bold','Trebuchet MS',system-ui,sans-serif;color:#fff;-webkit-text-stroke:2px #ff4fb4;paint-order:stroke fill;text-shadow:4px 4px 0 #8fd3ff}
h1 span{display:inline-block;animation:hop 1.2s ease-in-out infinite}
h1 span:nth-child(2){animation-delay:.15s}h1 span:nth-child(3){animation-delay:.3s}
h1 b{display:inline-block;font-size:1.5em;color:#ffe066;-webkit-text-stroke:3px #ff3fa4;letter-spacing:.02em;animation:wobble 2s ease-in-out infinite}
.stage{display:grid;grid-template-columns:1fr auto;align-items:end;gap:8px;margin-top:14px;padding:18px 8px 8px}
.rays{position:absolute;left:30%;top:45%;width:min(560px,140vw);aspect-ratio:1;transform:translate(-50%,-50%);background:repeating-conic-gradient(#fff6 0 10deg,#ffe06655 10deg 20deg);border-radius:50%;opacity:0;pointer-events:none;-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%)}
.netto,.buzz{border:0;background:none;padding:0;cursor:pointer;font:inherit;color:inherit}
.netto{grid-row:1/3;width:clamp(150px,42vw,240px);justify-self:center;transition:transform .8s cubic-bezier(.3,1.6,.5,1);transform-origin:bottom center}
.netto svg{width:100%;height:auto;animation:bounce 1.1s ease-in-out infinite;transform-origin:bottom center;filter:drop-shadow(0 8px 0 rgba(255,95,200,.25))}
.netto:focus-visible,.buzz:focus-visible,.pow:focus-visible,.give a:focus-visible{outline:4px dashed #ff3fa4;outline-offset:4px;border-radius:20px}
.bubble{position:relative;grid-column:1/3;margin:6px 0 0;padding:14px 18px;border:4px solid #ff7fc9;border-radius:28px;background:#fff;font-weight:700;font-size:clamp(.95rem,3.4vw,1.15rem);line-height:1.4;box-shadow:6px 6px 0 #8fd3ff}
.buzz{position:relative;width:clamp(80px,22vw,120px);align-self:start;transition:transform 1.2s ease-in,opacity 1.2s}
.buzz svg{width:100%;height:auto;animation:hover 0.9s ease-in-out infinite}
.wings{transform-origin:60px 30px;animation:flap .12s linear infinite alternate}
.buzz-says{display:block;font-size:.72rem;font-weight:700;background:#efe6ff;border-radius:10px;padding:3px 6px;color:#5b4775}
.power{margin-top:18px;padding:16px;border-radius:26px;background:rgba(255,255,255,.75);border:4px dotted #b48cff;text-align:center}
.power h2{margin:0 0 8px;font-size:1.1rem;color:#9b4fd1;letter-spacing:.1em}
.meter{position:relative;height:30px;border-radius:999px;background:#f3e8ff;border:3px solid #b48cff;overflow:hidden}
.fill{height:100%;background:linear-gradient(90deg,#ff7fc9,#ffe066,#7fd0ff,#b48cff);background-size:200% 100%;animation:shimmer 1.4s linear infinite;transition:width .4s cubic-bezier(.3,1.5,.5,1)}
.meter span{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;font-size:.85rem;color:#5a2a6e}
.pow{margin-top:12px;padding:14px 26px;border:0;border-radius:999px;background:linear-gradient(135deg,#ff5fc8,#b48cff);color:#fff;font:inherit;font-weight:900;font-size:1.15rem;cursor:pointer;box-shadow:0 6px 0 #a33b8e;animation:pulse 1s ease-in-out infinite}
.pow:active{transform:translateY(4px);box-shadow:0 2px 0 #a33b8e}
.pow:disabled{opacity:.85;cursor:wait}
.give{margin-top:18px;padding:18px;border-radius:30px;background:#fff;border:4px solid #7fd0ff;box-shadow:8px 8px 0 #ffb3e6;text-align:center;line-height:1.5;font-size:.95rem;transition:box-shadow .5s}
.give.glow{box-shadow:0 0 0 6px #ffe066,0 0 40px 10px #ff8fd8}
.give-head{margin:0;font-weight:900;color:#ff3fa4;font-size:1.15rem}
.give a{display:inline-block;margin-top:6px;padding:14px 24px;border-radius:999px;background:#ff3fa4;color:#fff;font-weight:900;font-size:1.15rem;text-decoration:none;box-shadow:0 6px 0 #b51f78;animation:hop 1.4s ease-in-out infinite}
.url{margin:10px 0 0;font-family:'Courier New',monospace;font-weight:700;color:#3a7fb0;word-break:break-all}
.tiny{margin:8px 0 0;font-size:.7rem;color:#9a6fa6}
.flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.particle{position:absolute;z-index:5;font-size:22px;line-height:1;pointer-events:none;transform:translate(-50%,-50%);animation:fly .95s cubic-bezier(.2,.8,.3,1) forwards;text-shadow:0 0 6px #fff}
.transforming .flash{animation:flash 2.2s ease-out}
.transforming .rays,.ultra .rays{opacity:1;animation:raySpin 3s linear infinite}
.transforming .netto{transform:scale(1.15) rotate(-6deg)}
.transforming .netto svg{animation:twirl .6s linear 3}
.ultra .netto{transform:scale(1.25)}
.ultra .netto svg{filter:drop-shadow(0 0 18px #ffe066) drop-shadow(0 0 30px #ff8fd8)}
.transforming .buzz,.ultra .buzz{transform:translate(160%,-260%) rotate(540deg);opacity:0}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes twirl{to{transform:rotateY(360deg)}}
@keyframes raySpin{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes twinkle{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1.2)}}
@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes wobble{0%,100%{transform:rotate(-3deg) scale(1)}50%{transform:rotate(3deg) scale(1.06)}}
@keyframes bounce{0%,100%{transform:translateY(0) scaleY(1)}40%{transform:translateY(-14px) scaleY(1.04)}80%{transform:translateY(0) scaleY(.94)}}
@keyframes hover{0%,100%{transform:translate(0,0)}50%{transform:translate(-4px,-6px)}}
@keyframes flap{to{transform:scaleY(.4)}}
@keyframes shimmer{to{background-position:200% 0}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes flash{0%,30%,60%{opacity:0}10%,40%{opacity:.9}100%{opacity:0}}
@keyframes fly{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.3) rotate(var(--rot))}}
.tuck{position:relative;max-width:760px;margin:18px auto 0;padding:16px;border-radius:26px;background:rgba(255,255,255,.85);border:4px solid #ffe066;text-align:center}
.tuck h2{margin:0;font-size:1.2rem;color:#ff3fa4;letter-spacing:.06em}
.tuck-help{margin:6px 0 10px;font-size:.92rem;color:#5b3a78}
.beds{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0;padding:0;list-style:none}
.beds li{position:relative;display:grid;justify-items:center;gap:2px;padding:10px 4px 8px;border-radius:18px;background:#fff0fa;border:3px dashed #ffb3e6;transition:background .3s}
.beds li.safe{background:#e9f8ff;border-style:solid;border-color:#7fd0ff}
.star{width:44px;height:44px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #ffe066;font-size:1.5rem;cursor:pointer}
.star:disabled{cursor:default;box-shadow:0 0 0 3px #7fd0ff}
.star:focus-visible{outline:4px dashed #ff3fa4;outline-offset:3px}
.skeeter{position:absolute;top:6px;right:10px;font-size:1.2rem;animation:hover-bob 1s ease-in-out infinite alternate}
@keyframes hover-bob{from{transform:translate(0,0)}to{transform:translate(-6px,4px)}}
.friend{font-size:1.8rem}
.name{font-size:.8rem;font-weight:900;color:#9b4fd1}
.tuck-count{margin:10px 0 0;font-weight:900;color:#5b3a78}
@media(max-width:480px){.stage{grid-template-columns:1fr}.netto{grid-row:auto}.buzz{position:absolute;right:4px;top:0}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.particle{opacity:.9;transform:translate(-50%,-50%)}}
</style>
