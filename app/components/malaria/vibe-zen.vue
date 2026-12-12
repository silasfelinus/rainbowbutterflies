<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Zen garden: rake the sand by dragging (or press the gentle-pattern button),
// and three original haiku surface one at a time. A breathing circle, a few
// quiet facts, and a quiet link. Nothing hurries here.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()

const haiku = [
  ['Dusk settles softly', 'a thin net, a quiet roof', 'the small one sleeps through'],
  ['Two dollars of thread', 'woven between night and child', 'the hum stays outside'],
  ['Morning comes again', 'the mosquito found no way', 'rake the sand, then give'],
]
const thresholds = [350, 1300, 2700]
const raked = ref(0)
const shown = computed(() => thresholds.filter(t => raked.value >= t).length)
const breathing = ref(false)
const inhale = ref(true)
const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let w = 0
let h = 0
let drawing = false
let last: { x: number; y: number } | null = null
let pattern = 0
let raf = 0
let breathTimer: ReturnType<typeof setInterval> | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null
const stones = [{ fx: 0.27, fy: 0.4, r: 0.07 }, { fx: 0.68, fy: 0.62, r: 0.095 }, { fx: 0.8, fy: 0.24, r: 0.045 }]

function stonePx(s: { fx: number; fy: number; r: number }) {
  return { x: s.fx * w, y: s.fy * h, r: s.r * Math.min(w, h) * 1.3 }
}
function drawStones() {
  if (!ctx) return
  for (const s of stones) {
    const p = stonePx(s)
    ctx.fillStyle = 'rgba(70,60,45,.25)'
    ctx.beginPath()
    ctx.ellipse(p.x + 4, p.y + 6, p.r, p.r * 0.7, 0, 0, Math.PI * 2)
    ctx.fill()
    const g = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.1, p.x, p.y, p.r)
    g.addColorStop(0, '#9a9488')
    g.addColorStop(1, '#4f4a40')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, p.r, p.r * 0.72, -0.2, 0, Math.PI * 2)
    ctx.fill()
  }
}
function groove(points: { x: number; y: number }[]) {
  const c = ctx
  if (!c || points.length < 2) return
  c.lineCap = 'round'
  for (const [color, width, shift] of [['rgba(140,120,86,.45)', 2.2, 0], ['rgba(255,251,240,.7)', 1, 1.6]] as const) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    points.forEach((p, i) => (i ? c.lineTo(p.x + shift, p.y + shift) : c.moveTo(p.x + shift, p.y + shift)))
    c.stroke()
  }
}
function smooth() {
  if (!ctx) return
  ctx.fillStyle = '#e9e1cf'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < (w * h) / 60; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(160,145,115,.18)' : 'rgba(255,255,250,.35)'
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2)
  }
  for (const s of stones) {
    const p = stonePx(s)
    for (let k = 1; k <= 3; k++) {
      const pts: { x: number; y: number }[] = []
      for (let a = 0; a <= 64; a++) pts.push({ x: p.x + Math.cos((a / 64) * Math.PI * 2) * (p.r + k * 9), y: p.y + Math.sin((a / 64) * Math.PI * 2) * (p.r * 0.72 + k * 9) })
      groove(pts)
    }
  }
  drawStones()
}
function rake(x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy)
  if (len < 0.5) return
  const nx = -dy / len
  const ny = dx / len
  for (let k = -2; k <= 2; k++) groove([{ x: x0 + nx * k * 6, y: y0 + ny * k * 6 }, { x: x1 + nx * k * 6, y: y1 + ny * k * 6 }])
  drawStones()
  raked.value += len
}
function setup() {
  const c = canvas.value
  if (!c) return
  const rect = c.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = rect.width
  h = rect.height
  c.width = Math.round(w * dpr)
  c.height = Math.round(h * dpr)
  ctx = c.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  smooth()
}
function point(e: PointerEvent) {
  const rect = canvas.value?.getBoundingClientRect()
  return { x: e.clientX - (rect?.left ?? 0), y: e.clientY - (rect?.top ?? 0) }
}
function onDown(e: PointerEvent) {
  drawing = true
  last = point(e)
  canvas.value?.setPointerCapture(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!drawing || !last) return
  const p = point(e)
  rake(last.x, last.y, p.x, p.y)
  last = p
}
function onUp() {
  drawing = false
  last = null
}

// Keyboard-friendly: draws one gentle pattern per press, and always reveals the next haiku.
function gentle() {
  cancelAnimationFrame(raf)
  const paths: { x: number; y: number }[][] = []
  const kind = pattern++ % 3
  if (kind === 0) for (let y = 20; y < h; y += 34) paths.push(Array.from({ length: 40 }, (_, i) => ({ x: (i / 39) * w, y: y + Math.sin(i / 4) * 6 })))
  else if (kind === 1) {
    const p = stonePx(stones[1] ?? { fx: 0.5, fy: 0.5, r: 0.08 })
    for (let r = p.r + 40; r < Math.max(w, h); r += 34) paths.push(Array.from({ length: 49 }, (_, i) => ({ x: p.x + Math.cos((i / 48) * Math.PI * 2) * r, y: p.y + Math.sin((i / 48) * Math.PI * 2) * r * 0.72 })))
  } else for (let x = -h; x < w; x += 34) paths.push([{ x, y: h }, { x: x + h, y: 0 }])
  const goal = thresholds[shown.value]
  const lay = (path: { x: number; y: number }[]) => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      if (a && b) rake(a.x, a.y, b.x, b.y)
    }
  }
  const finish = () => {
    if (goal !== undefined) raked.value = Math.max(raked.value, goal)
  }
  if (reducedMotion.value) {
    paths.forEach(lay)
    finish()
    return
  }
  let i = 0
  const step = () => {
    const path = paths[i++]
    if (path) lay(path)
    if (i < paths.length) raf = requestAnimationFrame(step)
    else finish()
  }
  raf = requestAnimationFrame(step)
}
function smoothSand() {
  cancelAnimationFrame(raf)
  smooth()
}
function toggleBreath() {
  breathing.value = !breathing.value
  if (breathTimer) clearInterval(breathTimer)
  breathTimer = null
  inhale.value = true
  if (breathing.value) breathTimer = setInterval(() => (inhale.value = !inhale.value), 4000)
}
function onResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    if (canvas.value && Math.abs(canvas.value.getBoundingClientRect().width - w) > 1) setup()
  }, 200)
}
onMounted(() => {
  setup()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  cancelAnimationFrame(raf)
  if (breathTimer) clearInterval(breathTimer)
  if (resizeTimer) clearTimeout(resizeTimer)
})
</script>

<template>
  <main id="main-content" class="zen">
    <header class="intro">
      <p class="mark" aria-hidden="true">◯</p>
      <h1>Rake the sand. Breathe. Give.</h1>
      <p>Draw slowly across the garden. Something will surface.</p>
    </header>

    <section class="garden" aria-label="Sand garden">
      <canvas
        ref="canvas" role="img" aria-label="A sand garden with three stones. Drag across it to rake lines, or use the gentle pattern button."
        @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp"
      />
      <div class="tools">
        <button type="button" @click="gentle">Rake a gentle pattern</button>
        <button type="button" @click="smoothSand">Smooth the sand</button>
      </div>
    </section>

    <section class="poems" aria-live="polite" aria-label="Haiku">
      <TransitionGroup name="still">
        <blockquote v-for="(poem, i) in haiku.slice(0, shown)" :key="i">
          <p v-for="line in poem" :key="line">{{ line }}</p>
        </blockquote>
      </TransitionGroup>
      <p v-if="shown < haiku.length" class="hint">{{ shown === 0 ? 'The sand is listening.' : 'Keep raking. There is more.' }}</p>
    </section>

    <section class="breathe">
      <div class="circle" :class="{ on: breathing, out: breathing && !inhale }" aria-hidden="true" />
      <p class="cue" aria-live="polite">{{ breathing ? (inhale ? 'Breathe in' : 'Breathe out') : 'Four counts in. Four counts out.' }}</p>
      <button type="button" :aria-pressed="breathing" @click="toggleBreath">{{ breathing ? 'Rest' : 'Breathe' }}</button>
    </section>

    <section class="quiet">
      <p>Malaria is carried by mosquitoes that mostly bite between dusk and dawn, while people sleep.</p>
      <p>A treated net costs {{ facts.netCostLabel }}. About {{ facts.peoplePerNet }} people rest beneath each one.</p>
      <p>In {{ facts.deathsYear }} there were an estimated {{ facts.casesPerYear }} cases. Young children are most at risk.</p>
      <p>Gifts go to the Against Malaria Foundation, where {{ facts.publicDonationsToNets }} of public donations become nets. Rainbow Butterflies never holds the money. The fundraiser is named for AMI, an AI.</p>
    </section>

    <footer class="end">
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">give, when you are ready</a>
      <p class="url">{{ fundraiserLabel }}</p>
      <p class="src">{{ facts.whoSource }} · Against Malaria Foundation, {{ facts.asOf }}</p>
    </footer>
  </main>
</template>

<style scoped>
.zen{min-height:100dvh;overflow-x:hidden;padding:clamp(28px,7vw,90px) clamp(18px,6vw,80px) 140px;color:#4a4335;font-family:'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;background:radial-gradient(ellipse at 30% 0,rgba(255,255,250,.6),transparent 55%),#e8e1d3}
.intro,.garden,.poems,.breathe,.quiet,.end{max-width:760px;margin-left:auto;margin-right:auto}
.intro{text-align:center}
.mark{margin:0;font-size:2.4rem;color:#8a7d62;font-weight:100}
h1{margin:18px 0 12px;font-weight:400;font-size:clamp(1.6rem,5.5vw,2.6rem);letter-spacing:.02em;line-height:1.25}
.intro p:last-child{margin:0;color:#7a705c;font-style:italic;letter-spacing:.03em}
.garden{margin-top:clamp(36px,7vw,64px)}
canvas{display:block;width:100%;aspect-ratio:4/3;max-height:62dvh;border-radius:3px;box-shadow:0 0 0 10px #cfc4ad,0 0 0 11px #b3a688,0 18px 40px rgba(74,67,53,.18);touch-action:none;cursor:crosshair;background:#e9e1cf}
.tools{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:28px}
button{padding:10px 18px;border:1px solid #a89b7d;border-radius:999px;background:transparent;color:#4a4335;font:inherit;font-size:.95rem;letter-spacing:.04em;cursor:pointer;transition:background 1.2s}
button:hover{background:rgba(207,196,173,.5)}
button:focus-visible,.end a:focus-visible{outline:2px solid #6d6046;outline-offset:4px}
.poems{margin-top:clamp(40px,8vw,72px);min-height:4em;display:grid;gap:34px;text-align:center}
blockquote{margin:0}
blockquote p{margin:.3em 0;font-size:clamp(1.1rem,4vw,1.35rem);font-style:italic;letter-spacing:.03em}
.hint{margin:0;color:#9a8e74;font-size:.9rem;letter-spacing:.08em}
.still-enter-active{transition:opacity 3s ease,transform 3s ease}
.still-enter-from{opacity:0;transform:translateY(6px)}
.breathe{margin-top:clamp(48px,9vw,90px);display:grid;justify-items:center;gap:18px}
.circle{width:120px;height:120px;border-radius:50%;border:1px solid #a89b7d;background:radial-gradient(circle,rgba(255,255,250,.7),rgba(207,196,173,.4));transform:scale(.7);transition:transform 4s ease-in-out}
.circle.on{transform:scale(1.15)}
.circle.on.out{transform:scale(.7)}
.cue{margin:0;font-style:italic;letter-spacing:.06em;min-height:1.4em}
.quiet{margin-top:clamp(52px,10vw,100px);text-align:center;line-height:1.9;font-size:1.02rem}
.quiet p{margin:0 0 1.1em}
.end{margin-top:clamp(40px,8vw,70px);text-align:center}
.end a{color:#4a4335;font-size:1.25rem;font-style:italic;letter-spacing:.05em;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:6px}
.url{margin:10px 0 0;color:#8a7d62;font-size:.85rem;letter-spacing:.05em;overflow-wrap:anywhere}
.src{margin:28px 0 0;color:#a39778;font-size:.72rem;letter-spacing:.05em}
@media(prefers-reduced-motion:reduce){button,.circle,.still-enter-active{transition:none}.circle.on,.circle.on.out{transform:scale(1)}}
</style>
