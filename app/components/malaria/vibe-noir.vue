<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { ComponentPublicInstance } from 'vue'

// Film noir: a hard-boiled detective works the case of the night biter.
// Flip the clue cards on the board; red string joins each find; when every
// clue is up, the case closes. Plus a desk lamp, because it is that kind of office.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

type Clue = { tag: string, label: string, evidence: string, tilt: number }
type Point = { x: number, y: number }

const clues: Clue[] = [
  { tag: 'EXHIBIT A', label: 'Time of the crimes', evidence: 'Dusk till dawn. Every time. The perp works nights, same as me.', tilt: -4 },
  { tag: 'EXHIBIT B', label: 'The weapon', evidence: 'A parasite, delivered by bite. Malaria rides in on infected Anopheles mosquitoes.', tilt: 3 },
  { tag: 'EXHIBIT C', label: 'The body count', evidence: `An estimated ${facts.casesPerYear} cases and ${facts.deathsPerYear} deaths in ${facts.deathsYear}. Says so in the ${facts.whoSource}.`, tilt: -2 },
  { tag: 'EXHIBIT D', label: 'The territory', evidence: `${facts.africaShare} of the deaths were in Africa. The perp has a favourite part of town.`, tilt: 5 },
  { tag: 'EXHIBIT E', label: 'The victims', evidence: 'Young children are most at risk. That is the part that keeps me up. That, and the buzzing.', tilt: -5 },
  { tag: 'EXHIBIT F', label: 'The thing it fears', evidence: `A long-lasting insecticide-treated net. ${facts.netCostLabel}. Covers about ${facts.peoplePerNet} sleepers. Tools like it stopped an estimated ${facts.livesSavedByTools} deaths in ${facts.deathsYear}.`, tilt: 2 },
]
const intro = 'She walked into my office at dusk. So did the mosquito. Only one of them was there to hire me.'

const flipped = ref<boolean[]>(clues.map(() => false))
const order = ref<number[]>([])
const lampOn = ref(true)
const typed = ref(intro)
const points = ref<Point[]>([])
const size = ref({ w: 100, h: 100 })
const board = ref<HTMLElement | null>(null)
const cardEls: (HTMLElement | null)[] = []
let typer: ReturnType<typeof setInterval> | null = null

const solved = computed(() => order.value.length === clues.length)

// The line-up: once every clue is up, the reader names the culprit. Wrong
// picks get an alibi; only the right one closes the case.
type Suspect = { id: string, emoji: string, name: string, alibi: string }
const suspects: Suspect[] = [
  { id: 'moth', emoji: '🦋', name: 'The Moth', alibi: 'Spent the whole night circling the porch light. Twelve witnesses. All moths, but still.' },
  { id: 'fly', emoji: '🪰', name: 'The Housefly', alibi: 'Annoying, sure. Day shift, though. Clocked out at sundown.' },
  { id: 'anopheles', emoji: '🦟', name: 'The Anopheles mosquito', alibi: '' },
  { id: 'ladybug', emoji: '🐞', name: 'The Ladybug', alibi: 'Eats aphids, minds the roses. Cleanest record in the garden.' },
]
const accused = ref<string | null>(null)
const cleared = ref<string[]>([])
const caught = computed(() => accused.value === 'anopheles')
const lastAlibi = computed(() => suspects.find(x => x.id === accused.value && x.alibi)?.alibi ?? '')

function accuse(s: Suspect) {
  accused.value = s.id
  if (s.id === 'anopheles') {
    tone(196, 0.5, 'triangle', 0.05)
    tone(247, 0.5, 'triangle', 0.05, 0.12)
    tone(294, 0.7, 'triangle', 0.05, 0.24)
    return
  }
  if (!cleared.value.includes(s.id)) cleared.value.push(s.id)
  tone(98, 0.25, 'sawtooth', 0.05)
  tone(92, 0.4, 'sawtooth', 0.05, 0.3)
}
const stringPath = computed(() => order.value.map(i => points.value[i]).filter((p): p is Point => Boolean(p)).map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '))

function setCard(el: Element | ComponentPublicInstance | null, i: number) {
  cardEls[i] = el instanceof HTMLElement ? el : null
}

function measure() {
  const b = board.value
  if (!b) return
  const r = b.getBoundingClientRect()
  size.value = { w: r.width, h: r.height }
  points.value = clues.map((_, i) => {
    const c = cardEls[i]?.getBoundingClientRect()
    return c ? { x: c.left - r.left + c.width / 2, y: c.top - r.top + 14 } : { x: 0, y: 0 }
  })
}

async function flip(i: number) {
  if (flipped.value[i]) return
  flipped.value[i] = true
  order.value.push(i)
  tone(120 + order.value.length * 30, 0.2, 'triangle', 0.05)
  await nextTick()
  measure()
}

function toggleLamp() {
  lampOn.value = !lampOn.value
  tone(lampOn.value ? 1600 : 1200, 0.03, 'square', 0.04)
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  if (!reducedMotion.value) {
    let n = 0
    typed.value = ''
    typer = setInterval(() => {
      n++
      typed.value = intro.slice(0, n)
      if (n >= intro.length && typer) { clearInterval(typer); typer = null }
    }, 45)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  if (typer) clearInterval(typer)
})
</script>

<template>
  <main id="main-content" class="noir" :class="{ dark: !lampOn }">
    <div class="rain" aria-hidden="true" />
    <div class="blinds" aria-hidden="true" />

    <header class="file">
      <p class="stamp-top">CASE FILE No. 0-DUSK · CONFIDENTIAL</p>
      <h1>The Case of the Night Biter</h1>
      <p class="voice">
        <span class="visually-hidden">{{ intro }}</span>
        <span aria-hidden="true">{{ typed }}<span class="caret">▌</span></span>
      </p>
      <button type="button" class="lamp" :aria-pressed="lampOn" @click="toggleLamp">
        <span aria-hidden="true">💡</span> Desk lamp: {{ lampOn ? 'on' : 'off' }}
      </button>
    </header>

    <section class="case" aria-labelledby="board-title">
      <h2 id="board-title">The board</h2>
      <p class="hint">Six clues. Pinned, crooked, waiting. Turn them over. {{ order.length }} of {{ clues.length }} examined.</p>
      <div ref="board" class="board">
        <svg class="string" :viewBox="`0 0 ${size.w} ${size.h}`" preserveAspectRatio="none" aria-hidden="true">
          <path v-if="order.length > 1" :d="stringPath" fill="none" stroke="#b3121b" stroke-width="2.5" stroke-linejoin="round" />
        </svg>
        <button
          v-for="(c, i) in clues" :key="c.tag" :ref="el => setCard(el, i)" type="button" class="card"
          :class="{ on: flipped[i] }" :style="{ '--tilt': `${c.tilt}deg` }" :aria-pressed="flipped[i]"
          :aria-label="flipped[i] ? `${c.tag}, ${c.label}: ${c.evidence}` : `${c.tag}: ${c.label}. Turn over.`"
          @click="flip(i)"
        >
          <span class="pin" aria-hidden="true" />
          <span class="inner" aria-hidden="true">
            <span class="face front"><b>{{ c.tag }}</b><em>{{ c.label }}</em><small>turn over</small></span>
            <span class="face back"><b>{{ c.label }}</b>{{ c.evidence }}</span>
          </span>
        </button>
      </div>
    </section>

    <section v-if="solved && !caught" class="lineup" aria-labelledby="lineup-title">
      <h2 id="lineup-title">The line-up</h2>
      <p class="hint">Four usual suspects under the hot light. One of them works nights. Point the finger.</p>
      <div class="suspects">
        <button
          v-for="s in suspects" :key="s.id" type="button" class="suspect" :class="{ cleared: cleared.includes(s.id) }"
          :disabled="cleared.includes(s.id)" :aria-label="cleared.includes(s.id) ? `${s.name}, cleared` : `Accuse ${s.name}`"
          @click="accuse(s)"
        >
          <span class="mug" aria-hidden="true">{{ s.emoji }}</span>
          <span class="name">{{ s.name }}</span>
          <span v-if="cleared.includes(s.id)" class="alibi-tag" aria-hidden="true">ALIBI</span>
        </button>
      </div>
      <p class="alibi" aria-live="polite">{{ lastAlibi }}</p>
    </section>

    <section v-if="caught" class="closed" aria-live="polite">
      <p class="closed-stamp">CASE CLOSED</p>
      <p><b>The culprit:</b> the Anopheles mosquito. Small. Patient. Works the night shift.</p>
      <p><b>The solution:</b> nets. Long-lasting, insecticide-treated, hung over the bed. {{ facts.netCostLabel }} a piece. The kind of muscle that never sleeps so you can.</p>
      <p>I don't take the money. Nobody here does. It goes straight to the Against Malaria Foundation, where {{ facts.publicDonationsToNets }} of public donations buy nets. Rainbow Butterflies never touches it. Clean hands, in a dirty town.</p>
      <a class="hire" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Hire the right muscle ↗</a>
      <p class="addr">{{ fundraiserLabel }}</p>
    </section>

    <footer class="fine">
      <p>The fundraiser goes by {{ facts.fundraiserName }}. AMI is an AI, not a dame and not a detective. It has raised {{ facts.fundraiserRaised }} for {{ facts.fundraiserNets }} nets since {{ facts.fundraiserSince }}. Address on the card: <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>. Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).</p>
    </footer>
  </main>
</template>

<style scoped>
.noir{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(22px,5vw,56px) clamp(14px,4vw,48px) 140px;background:radial-gradient(ellipse at 70% 10%,#4a4a4a,#141414 60%,#050505);color:#e8e8e8;font-family:Georgia,'Times New Roman',serif;transition:background .4s}
.noir.dark{background:radial-gradient(ellipse at 70% 10%,#1d1d1d,#070707 60%,#000)}
.rain{position:absolute;inset:-50% 0 0;background:repeating-linear-gradient(100deg,transparent 0 22px,rgba(255,255,255,.07) 22px 23px);animation:rain .6s linear infinite;pointer-events:none}
.blinds{position:absolute;inset:0;background:repeating-linear-gradient(-14deg,rgba(255,255,255,.07) 0 26px,transparent 26px 52px);pointer-events:none;transition:opacity .4s}
.dark .blinds{opacity:.25}
.file,.case,.closed,.fine{position:relative;max-width:900px;margin:0 auto}
.file{padding:18px;background:#d9d4c7;color:#1a1a1a;font-family:'Courier New',Courier,monospace;box-shadow:0 18px 40px rgba(0,0,0,.6);transform:rotate(-.6deg)}
.stamp-top{margin:0;font-size:.7rem;letter-spacing:.2em;color:#555}
h1{margin:6px 0 10px;font-family:Georgia,serif;font-size:clamp(1.8rem,6vw,3rem);line-height:1.05;letter-spacing:-.01em}
.voice{margin:0;min-height:3em;font-size:clamp(.95rem,3vw,1.1rem);line-height:1.5}
.caret{animation:blink 1s steps(1) infinite}
.lamp{margin-top:12px;padding:8px 14px;border:2px solid #1a1a1a;background:#1a1a1a;color:#f2f2f2;font:700 .8rem 'Courier New',monospace;cursor:pointer}
.lamp[aria-pressed="false"]{background:transparent;color:#1a1a1a}
.case{margin-top:30px}
.case h2{margin:0;font-size:1.5rem;letter-spacing:.08em;text-transform:uppercase}
.hint{margin:4px 0 14px;color:#bdbdbd;font-style:italic}
.board{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,42%),1fr));gap:clamp(14px,3vw,26px);padding:clamp(16px,4vw,30px);background:#55524c;background-image:radial-gradient(rgba(0,0,0,.25) 1px,transparent 1px);background-size:6px 6px;border:10px solid #222;box-shadow:inset 0 0 50px rgba(0,0,0,.7)}
.dark .board{box-shadow:inset 0 0 120px rgba(0,0,0,.95)}
.string{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
.card{position:relative;min-height:200px;padding:0;border:0;background:transparent;transform:rotate(var(--tilt));perspective:700px;cursor:pointer;color:#1a1a1a}
.pin{position:absolute;left:50%;top:6px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ff6b6b,#7a0a0a);box-shadow:0 2px 3px rgba(0,0,0,.6);z-index:3}
.inner{position:relative;display:block;height:100%;min-height:200px;transform-style:preserve-3d;transition:transform .6s}
.card.on .inner{transform:rotateY(180deg)}
.face{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:26px 12px 12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 8px 16px rgba(0,0,0,.5);text-align:left}
.front{background:#efe9da;font-family:'Courier New',monospace;justify-content:center;align-items:center;text-align:center}
.front b{font-size:.8rem;letter-spacing:.2em}
.front em{font-family:Georgia,serif;font-size:1.1rem}
.front small{font-size:.65rem;color:#666;letter-spacing:.2em;text-transform:uppercase}
.back{transform:rotateY(180deg);background:#fff;font-size:.78rem;line-height:1.4;font-family:Georgia,serif}
.back b{font-family:'Courier New',monospace;font-size:.72rem;letter-spacing:.12em;text-transform:uppercase}
.card:focus-visible,.lamp:focus-visible,a:focus-visible{outline:3px solid #fff;outline-offset:4px}
.lineup{position:relative;max-width:900px;margin:30px auto 0}
.lineup h2{margin:0;font-size:1.5rem;letter-spacing:.08em;text-transform:uppercase}
.suspects{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,44%),1fr));gap:12px;padding:18px;background:repeating-linear-gradient(0deg,#1c1c1c 0 28px,#262626 28px 30px);border:2px solid #444}
.suspect{position:relative;display:grid;justify-items:center;gap:6px;min-height:120px;padding:14px 8px;border:2px solid #e8e8e8;background:#111;color:#e8e8e8;font:700 .85rem 'Courier New',monospace;cursor:pointer}
.suspect:hover:not(:disabled){background:#2a2a2a}
.suspect.cleared{opacity:.45;cursor:default}
.mug{font-size:2.4rem;filter:grayscale(1) contrast(1.2)}
.alibi-tag{position:absolute;top:8px;right:8px;padding:2px 6px;border:2px solid #e8e8e8;font-size:.62rem;letter-spacing:.14em;transform:rotate(8deg)}
.suspect:focus-visible{outline:3px solid #fff;outline-offset:3px}
.alibi{min-height:1.5em;margin:10px 0 0;color:#d9d4c7;font-style:italic}
.closed{margin-top:34px;padding:22px;background:#0b0b0b;border:2px solid #e8e8e8;line-height:1.6;animation:fade .8s ease}
.closed-stamp{display:inline-block;margin:0 0 10px;padding:4px 14px;border:4px solid #e8e8e8;font:900 clamp(1.4rem,6vw,2.4rem) 'Courier New',monospace;letter-spacing:.14em;transform:rotate(-6deg)}
.hire{display:inline-block;margin-top:8px;padding:12px 22px;background:#e8e8e8;color:#0b0b0b;font:700 1rem 'Courier New',monospace;letter-spacing:.1em;text-transform:uppercase;text-decoration:none}
.addr{margin:8px 0 0;font-family:'Courier New',monospace;color:#bdbdbd;word-break:break-all}
.fine{margin-top:30px;font-size:.74rem;line-height:1.6;color:#9a9a9a}
.fine a{color:#e8e8e8;word-break:break-all}
.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes rain{from{transform:translateY(0)}to{transform:translateY(46px)}}
@keyframes blink{50%{opacity:0}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.rain,.caret,.closed{animation:none}.inner,.blinds,.noir{transition:none}}
</style>
