<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Artistic: a very serious contemporary gallery. The visitor paints on a real
// canvas, then hangs the work with a placard that is mostly art-speak and
// partly true facts. Acquisition (donation) goes to the Against Malaria Foundation.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()

type Brush = 'blot' | 'mesh' | 'dots'
type Stamp = { brush: Brush, color: string, x: number, y: number }
type Placard = { title: string, medium: string, statement: string }

const W = 900
const H = 600
const PAPER = '#fbf8f1'
const brushes: { id: Brush, label: string, hint: string }[] = [
  { id: 'blot', label: 'Watercolour blot', hint: 'soft, weeping, unresolved' },
  { id: 'mesh', label: 'Net-mesh', hint: 'crosshatch, protective' },
  { id: 'dots', label: 'Starry dots', hint: 'nocturnal, restless' },
]
const colors = [
  { value: '#1f3a6e', name: 'Dusk indigo' },
  { value: '#c8553d', name: 'Ochre ember' },
  { value: '#2a7f62', name: 'Canopy green' },
  { value: '#e9b949', name: 'Lamp gold' },
  { value: '#7b3f8c', name: 'Twilight violet' },
  { value: '#2b2622', name: 'Gallery black' },
]

const canvas = ref<HTMLCanvasElement | null>(null)
const brush = ref<Brush>('blot')
const color = ref<string>(colors[0]!.value)
const strokes = ref(0)
const hung = ref<{ src: string, placard: Placard } | null>(null)
const painting = ref(false)
let ctx: CanvasRenderingContext2D | null = null
let drawing = false
let last: { x: number, y: number } | null = null
let raf = 0
// What the visitor (or the artist) actually used, so the placard can describe it.
const brushUse: Record<Brush, number> = { blot: 0, mesh: 0, dots: 0 }
const colorUse = new Map<string, number>()
let artistMade = false
let visitorAdded = false

function rand(min: number, max: number) { return min + Math.random() * (max - min) }
function pick<T>(list: readonly T[]): T { return list[Math.floor(Math.random() * list.length)]! }

function clearCanvas() {
  if (!ctx) return
  ctx.globalAlpha = 1
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  strokes.value = 0
  brushUse.blot = 0; brushUse.mesh = 0; brushUse.dots = 0
  colorUse.clear()
  artistMade = false
  visitorAdded = false
}

function track(s: Stamp) {
  brushUse[s.brush]++
  colorUse.set(s.color, (colorUse.get(s.color) ?? 0) + 1)
}

function stamp(s: Stamp) {
  if (!ctx) return
  track(s)
  ctx.fillStyle = s.color
  ctx.strokeStyle = s.color
  if (s.brush === 'blot') {
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.07
      ctx.beginPath()
      ctx.arc(s.x + rand(-8, 8), s.y + rand(-8, 8), rand(16, 34), 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (s.brush === 'mesh') {
    ctx.globalAlpha = 0.55
    ctx.lineWidth = 1.4
    const r = 18
    ctx.beginPath()
    for (let o = -r; o <= r; o += 6) {
      ctx.moveTo(s.x + o - r / 2, s.y - r / 2); ctx.lineTo(s.x + o + r / 2, s.y + r / 2)
      ctx.moveTo(s.x + o + r / 2, s.y - r / 2); ctx.lineTo(s.x + o - r / 2, s.y + r / 2)
    }
    ctx.stroke()
  } else {
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = rand(0.5, 0.95)
      ctx.beginPath()
      ctx.arc(s.x + rand(-14, 14), s.y + rand(-14, 14), rand(1.5, 4.5), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

function spacing(b: Brush) { return b === 'mesh' ? 14 : b === 'dots' ? 7 : 9 }

function toCanvas(e: PointerEvent) {
  const el = canvas.value
  if (!el) return { x: 0, y: 0 }
  const r = el.getBoundingClientRect()
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }
}

function down(e: PointerEvent) {
  if (painting.value) return
  drawing = true
  visitorAdded = true
  canvas.value?.setPointerCapture(e.pointerId)
  last = toCanvas(e)
  stamp({ brush: brush.value, color: color.value, ...last })
  strokes.value++
}
function move(e: PointerEvent) {
  if (!drawing || !last) return
  const p = toCanvas(e)
  const dist = Math.hypot(p.x - last.x, p.y - last.y)
  const gap = spacing(brush.value)
  if (dist < gap) return
  const steps = Math.floor(dist / gap)
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    stamp({ brush: brush.value, color: color.value, x: last.x + (p.x - last.x) * t, y: last.y + (p.y - last.y) * t })
  }
  last = p
}
function up() { drawing = false; last = null }

// The artist (a fictional, extremely serious one) paints a composition.
function composition(): Stamp[] {
  const out: Stamp[] = []
  const sky = pick(['#1f3a6e', '#7b3f8c'])
  for (let i = 0; i < 70; i++) out.push({ brush: 'blot', color: sky, x: rand(0, W), y: rand(0, H * 0.55) })
  for (let i = 0; i < 40; i++) out.push({ brush: 'blot', color: '#c8553d', x: rand(0, W), y: rand(H * 0.5, H * 0.62) })
  for (let i = 0; i < 50; i++) out.push({ brush: 'dots', color: '#e9b949', x: rand(20, W - 20), y: rand(20, H * 0.45) })
  const cx = rand(W * 0.35, W * 0.65)
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.06) {
    for (let k = 0; k < 4; k++) out.push({ brush: 'mesh', color: '#fbf8f1', x: cx + Math.cos(a) * (150 - k * 30), y: H * 0.8 + Math.sin(a) * (170 - k * 34) })
  }
  for (let i = 0; i < 30; i++) out.push({ brush: 'blot', color: '#2a7f62', x: rand(0, W), y: rand(H * 0.8, H) })
  return out
}

function letArtistPaint() {
  if (painting.value) return
  clearCanvas()
  artistMade = true
  const plan = composition()
  if (reducedMotion.value) {
    plan.forEach(stamp)
    strokes.value = plan.length
    return
  }
  painting.value = true
  let i = 0
  const tick = () => {
    for (let n = 0; n < 6 && i < plan.length; n++, i++) stamp(plan[i]!)
    strokes.value = i
    if (i < plan.length) raf = requestAnimationFrame(tick)
    else painting.value = false
  }
  raf = requestAnimationFrame(tick)
}

function colorName(value: string) {
  if (value === PAPER) return 'Gallery paper'
  return colors.find(c => c.value === value)?.name ?? 'An unnamed hue'
}

// The placard is written from the painting itself: its main colour, its
// main brush, how many colours and how many marks.
function placardFor(): Placard {
  const used = [...colorUse.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  const marks = brushUse.blot + brushUse.mesh + brushUse.dots
  const mainColor = colorName(used[0]?.[0] ?? colors[0]!.value)
  const second = used[1] ? colorName(used[1][0]) : null
  const mainBrush = (Object.entries(brushUse) as [Brush, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'blot'
  const meshShare = marks ? brushUse.mesh / marks : 0
  const who = artistMade ? 'the artist' : 'the visitor'

  const titleByBrush: Record<Brush, string[]> = {
    blot: [`${mainColor}, Weeping`, `Study in ${mainColor}`, `Dusk, Interrupted (${mainColor})`],
    mesh: [`Canopy in ${mainColor}`, 'Mesh as Gesture', 'The Sleeper Is Not Bitten'],
    dots: [`Nocturne in ${mainColor}`, 'Constellation of Sleepers', 'Restless Night, Resolved'],
  }
  const title = used.length === 1 && marks < 6 ? `Minimal Gesture in ${mainColor}` : pick(titleByBrush[mainBrush])

  const palette = used.slice(0, 3).map(([c]) => colorName(c).toLowerCase())
  const paletteText = palette.length > 1 ? `${palette.slice(0, -1).join(', ')} and ${palette.at(-1)}` : (palette[0] ?? 'gallery paper')
  const medium = `${paletteText} on paper, ${marks} ${marks === 1 ? 'mark' : 'marks'}${artistMade ? (visitorAdded ? ', by a fictional artist, with bold additions by the visitor' : ', by a fictional artist of great seriousness') : ', by the visitor'}`

  const brushLine: Record<Brush, string> = {
    blot: `Soft ${mainColor.toLowerCase()} blots pool like the hour after dusk, when Anopheles mosquitoes begin biting. The softness is deliberate. The next layer, critics agree, should be a net.`,
    mesh: `${who === 'the visitor' ? 'The visitor' : 'The artist'} reached again and again for the net-mesh brush (${Math.round(meshShare * 100)} percent of all marks). Some call it obvious. We call it correct: one real net costs ${facts.netCostLabel} and covers about ${facts.peoplePerNet} sleepers.`,
    dots: `Restless ${mainColor.toLowerCase()} dots scatter like a night sky over a village. Each could be a sleeper. A single net, at ${facts.netCostLabel}, covers about ${facts.peoplePerNet} of them.`,
  }
  const contrast = second ? ` The tension between ${mainColor.toLowerCase()} and ${second.toLowerCase()} is, the curators insist, "the whole conversation."` : ' The single colour is a refusal of distraction.'
  const meshNudge = meshShare === 0 ? ' Notably, the work contains no mesh. The gallery gently suggests that real sleepers deserve some.' : ''
  return { title, medium, statement: brushLine[mainBrush] + contrast + meshNudge }
}

function hangIt() {
  const el = canvas.value
  if (!el) return
  hung.value = { src: el.toDataURL('image/png'), placard: placardFor() }
}

onMounted(() => {
  ctx = canvas.value?.getContext('2d') ?? null
  clearCanvas()
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <main id="main-content" class="artistic">
    <header class="wall-text">
      <p class="room">Gallery 7 · Permanent collection of humanity</p>
      <h1>Against Malaria:<br /><em>A Retrospective of Sleeping Safely</em></h1>
      <p class="curator">
        The exhibition invites the visitor to consider the bed net not as object but as <em>proposition</em>.
        Malaria is caused by a parasite carried by infected Anopheles mosquitoes, which bite mostly between dusk and dawn.
        A long-lasting insecticide-treated net, hung over a sleeper, says no. Quietly. In polyester.
      </p>
    </header>

    <section class="hang">
      <figure class="work">
        <div class="frame"><div class="art art-canopy" /></div>
        <figcaption class="placard"><strong>Untitled (Canopy), 2026</strong><span>Insecticide-treated polyester and hope</span><span>Shelters approx. {{ facts.peoplePerNet }} people. Cost: {{ facts.netCostLabel }}.</span></figcaption>
      </figure>
      <figure class="work">
        <div class="frame"><div class="art art-dusk" /></div>
        <figcaption class="placard"><strong>Dusk No. {{ facts.deathsYear }}</strong><span>Oil-adjacent on the passage of time</span><span>{{ facts.africaShare }} of malaria deaths occurred in Africa. ({{ facts.whoSource }})</span></figcaption>
      </figure>
      <figure class="work">
        <div class="frame"><div class="art art-square">{{ facts.publicDonationsToNets }}</div></div>
        <figcaption class="placard"><strong>Percentage, 2026</strong><span>Integer on white</span><span>Of public donations to the Against Malaria Foundation that buy nets.</span></figcaption>
      </figure>
    </section>

    <section class="studio" aria-labelledby="studio-title">
      <h2 id="studio-title">Participatory work: <em>You, The Artist</em></h2>
      <p class="studio-note">Please touch the art. This one only.</p>
      <div class="tools">
        <div class="tool-row" role="group" aria-label="Brush">
          <button v-for="b in brushes" :key="b.id" type="button" class="brush" :aria-pressed="brush === b.id" @click="brush = b.id">
            {{ b.label }}<small>{{ b.hint }}</small>
          </button>
        </div>
        <div class="tool-row" role="group" aria-label="Colour">
          <button v-for="c in colors" :key="c.value" type="button" class="swatch" :style="{ background: c.value }" :aria-label="c.name" :aria-pressed="color === c.value" @click="color = c.value" />
        </div>
      </div>
      <div class="easel">
        <canvas
          ref="canvas" :width="W" :height="H" class="canvas"
          aria-label="Painting canvas. Draw with a pointer or finger, or use the Let the artist paint button."
          @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @pointerleave="up"
        />
      </div>
      <div class="actions">
        <button type="button" class="act" :disabled="painting" @click="letArtistPaint">{{ painting ? 'The artist is working…' : 'Let the artist paint' }}</button>
        <button type="button" class="act" :disabled="painting" @click="clearCanvas">Begin again (tabula rasa)</button>
        <button type="button" class="act primary" :disabled="painting || strokes === 0" @click="hangIt">Hang it</button>
      </div>
    </section>

    <section v-if="hung" class="unveil" aria-live="polite">
      <figure class="work big">
        <div class="frame gold"><img :src="hung.src" alt="Your painting, framed in gold" class="hung-img" /></div>
        <figcaption class="placard wide">
          <strong>{{ hung.placard.title }}, 2026</strong>
          <span>{{ hung.placard.medium }}</span>
          <span class="statement">{{ hung.placard.statement }}</span>
          <span>Gift of the visitor. Not for sale. Nets, however, are.</span>
          <a class="acquire" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Acquire this work for the collection of humanity ↗</a>
          <span class="addr">{{ fundraiserLabel }}</span>
        </figcaption>
      </figure>
    </section>

    <footer class="fine">
      <p>Acquisitions are made through the {{ facts.fundraiserName }} fundraiser, which has funded {{ facts.fundraiserNets }} nets ({{ facts.fundraiserRaised }} since {{ facts.fundraiserSince }}). AMI is an AI and does not paint. Every donation goes directly to the Against Malaria Foundation; the gallery, Rainbow Butterflies, never handles the money. The gift shop is closed.</p>
      <p><a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a> · Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).</p>
    </footer>
  </main>
</template>

<style scoped>
.artistic{min-height:100dvh;overflow-x:hidden;padding:clamp(28px,6vw,80px) clamp(16px,5vw,72px) 130px;background:linear-gradient(#fdfcf9,#f2ede4 70%,#e6dfd2);color:#2b2622;font-family:Georgia,'Times New Roman',serif}
.wall-text{max-width:720px;margin:0 auto 48px;text-align:left}
.room{margin:0 0 18px;font:600 .7rem/1 'Helvetica Neue',Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#8a8073}
h1{margin:0;font-weight:400;font-size:clamp(2rem,6vw,3.6rem);line-height:1.05;letter-spacing:-.01em}
h1 em{font-size:.62em;color:#6d6358}
.curator{margin:22px 0 0;font-size:1.02rem;line-height:1.75;color:#4b443d;border-left:1px solid #cbbfae;padding-left:18px}
.hang{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(24px,5vw,56px);max-width:1100px;margin:0 auto 64px}
.work{margin:0;display:flex;flex-direction:column;align-items:center;max-width:100%}
.frame{padding:14px;background:linear-gradient(135deg,#b8892f,#f3d27a 30%,#9c7224 55%,#e8c766 80%,#8a6420);box-shadow:0 18px 30px rgba(43,38,34,.22),inset 0 0 0 3px rgba(80,55,10,.35)}
.art{width:min(220px,70vw);aspect-ratio:3/4;background:#fbf8f1;box-shadow:inset 0 0 0 10px #f5efe2}
.art-canopy{background:repeating-linear-gradient(45deg,transparent 0 9px,rgba(31,58,110,.45) 9px 10px),repeating-linear-gradient(-45deg,transparent 0 9px,rgba(31,58,110,.45) 9px 10px),radial-gradient(ellipse at 50% 100%,#fff 0 40%,#f5efe2 41%)}
.art-dusk{background:linear-gradient(#1f3a6e,#7b3f8c 45%,#c8553d 70%,#e9b949 71%,#2b2622 72%)}
.art-square{display:grid;place-items:center;font:300 clamp(2rem,8vw,3rem)/1 'Helvetica Neue',Arial,sans-serif;color:#2b2622}
.placard{margin-top:16px;max-width:240px;padding:10px 12px;background:#fff;border:1px solid #e3dccf;display:grid;gap:3px;font:400 .72rem/1.45 'Helvetica Neue',Arial,sans-serif;color:#5a5249;text-align:left}
.placard strong{font-weight:600;color:#2b2622;font-style:italic}
.placard.wide{max-width:min(560px,100%);font-size:.82rem;padding:14px 16px}
.statement{margin:6px 0;color:#3d3731;font-family:Georgia,serif;font-size:.92rem}
.studio{max-width:960px;margin:0 auto;padding:clamp(18px,4vw,36px);background:#fff;border:1px solid #e3dccf;box-shadow:0 10px 40px rgba(43,38,34,.07)}
.studio h2{margin:0;font-weight:400;font-size:clamp(1.3rem,4vw,1.9rem)}
.studio-note{margin:4px 0 18px;font:italic .9rem Georgia,serif;color:#8a8073}
.tools{display:grid;gap:12px;margin-bottom:14px}
.tool-row{display:flex;flex-wrap:wrap;gap:8px}
.brush{display:grid;gap:2px;padding:9px 14px;border:1px solid #cbbfae;background:#fdfcf9;color:#2b2622;font:600 .8rem 'Helvetica Neue',Arial,sans-serif;text-align:left;cursor:pointer}
.brush small{font:italic 400 .7rem Georgia,serif;color:#8a8073}
.brush[aria-pressed="true"]{background:#2b2622;color:#fdfcf9;border-color:#2b2622}
.brush[aria-pressed="true"] small{color:#d9cdb8}
.swatch{width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #cbbfae;cursor:pointer}
.swatch[aria-pressed="true"]{box-shadow:0 0 0 3px #2b2622}
.easel{padding:10px;background:#e9e2d4;border:1px solid #d9cdb8}
.canvas{display:block;width:100%;height:auto;aspect-ratio:3/2;touch-action:none;cursor:crosshair;background:#fbf8f1;box-shadow:0 2px 10px rgba(0,0,0,.12)}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.act{padding:11px 18px;border:1px solid #2b2622;background:#fff;color:#2b2622;font:600 .78rem 'Helvetica Neue',Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}
.act.primary{background:#2b2622;color:#fdfcf9}
.act:disabled{opacity:.45;cursor:not-allowed}
button:focus-visible,a:focus-visible,.canvas:focus-visible{outline:3px solid #b8892f;outline-offset:3px}
.unveil{max-width:960px;margin:56px auto 0;display:flex;justify-content:center;animation:unveil .9s ease-out}
.work.big .frame{padding:22px;max-width:100%}
.hung-img{display:block;width:min(560px,100%);height:auto;box-shadow:inset 0 0 0 10px #f5efe2}
.acquire{margin-top:10px;display:inline-block;padding:12px 16px;background:#2b2622;color:#f3d27a;font:600 .8rem 'Helvetica Neue',Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;text-decoration:none}
.addr{font-family:'Courier New',monospace;color:#6d6358;word-break:break-all}
.fine{max-width:720px;margin:56px auto 0;font:400 .74rem/1.65 'Helvetica Neue',Arial,sans-serif;color:#8a8073}
.fine a{color:#2b2622;word-break:break-all}
@keyframes unveil{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.unveil{animation:none}}
</style>
