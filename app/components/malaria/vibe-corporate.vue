<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

// Corporate synergy: a quarterly deck about bed nets, delivered with total
// sincerity. Play Buzzword Bingo during the presentation; a full line unlocks
// the KPI slide (real numbers) and the Action Item.
const { fundraiserUrl, fundraiserLabel, facts, netsFor, peopleFor } = useMalariaPitch()
const { tone } = useTinySynth()

const buzzwords = [
  'Leverage', 'Move the needle', 'Scalable impact', 'Synergy',
  'Circle back', 'Low-hanging fruit', 'Deep dive', 'Bandwidth',
  'Paradigm shift', 'North Star', 'Value-add', 'Take it offline',
  'Best-in-class', 'Holistic', 'Net-net', 'Boil the ocean',
]

const board = ref<string[]>([...buzzwords])
const marked = ref<boolean[]>(Array.from({ length: 16 }, () => false))
const slide = ref(0)
const unlocked = ref(false)
const banner = ref(false)

onMounted(() => {
  // Shuffle after mount so the server and browser agree on first paint.
  const copy = [...buzzwords]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const a = copy[i]
    const b = copy[j]
    if (a !== undefined && b !== undefined) {
      copy[i] = b
      copy[j] = a
    }
  }
  board.value = copy
})

const lines: number[][] = [
  [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15],
  [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15],
  [0, 5, 10, 15], [3, 6, 9, 12],
]
const completedLines = computed(() => lines.filter(line => line.every(i => marked.value[i])))
const winning = computed(() => new Set(completedLines.value.flat()))
const markedCount = computed(() => marked.value.filter(Boolean).length)

function toggle(i: number) {
  marked.value[i] = !marked.value[i]
  tone(marked.value[i] ? 880 : 440, 0.06, 'square', 0.03)
}

watch(() => completedLines.value.length, (count, before) => {
  if (count > 0 && count > (before ?? 0)) {
    unlocked.value = true
    banner.value = true
    slide.value = 3
    tone(523, 0.12, 'triangle', 0.05)
    tone(659, 0.12, 'triangle', 0.05, 0.12)
    tone(784, 0.12, 'triangle', 0.05, 0.24)
    tone(1047, 0.4, 'triangle', 0.05, 0.36)
  }
})

const slides = [
  { title: 'Synergizing Net-Based Outcomes Q4', notes: 'Thank you all for making the time. I know everyone is at capacity, so let us get aligned and unpack this. Bingo cards are below. Please engage authentically.' },
  { title: 'Problem Space: Market Overview', notes: 'The competitor here is malaria. It is not a good competitor. It does not play fair and it is, frankly, not aligned with our values.' },
  { title: 'Solution Architecture: Horizontal Net Deployment', notes: 'Key insight from the deep dive: the threat actor operates on a night shift. Our solution sits directly on top of the bed during peak exposure. Literally on top.' },
  { title: 'KPI Dashboard & Action Items', notes: 'If you are seeing this slide, stakeholder alignment has been achieved. Congratulations on your engagement metrics.' },
]
const current = computed(() => slides[slide.value] ?? slides[0]!)

const tiers = [2, 20, 100, 200]
const maxPeople = peopleFor(200) || 1
const tierBars = computed(() => tiers.map(d => ({ dollars: d, nets: netsFor(d), people: peopleFor(d), pct: Math.max(3, Math.round((peopleFor(d) / maxPeople) * 82)) })))
const africaPct = parseInt(facts.africaShare, 10)

function prev() { if (slide.value > 0) slide.value-- }
function next() { if (slide.value < slides.length - 1) slide.value++ }
</script>

<template>
  <main id="main-content" class="corporate">
    <div class="deck" aria-roledescription="slide deck">
      <header class="chrome">
        <span class="logo" aria-hidden="true">◆</span>
        <span>Rainbow Butterflies · Strategy Pod</span>
        <span class="conf">INTERNAL · PRE-DECISIONAL · VIBES ONLY</span>
      </header>

      <section class="slide" :aria-label="`Slide ${slide + 1} of ${slides.length}: ${current.title}`" aria-live="polite">
        <component :is="slide === 0 ? 'h1' : 'h2'" class="slide-title">{{ current.title }}</component>

        <div v-if="slide === 0" class="title-slide">
          <p class="subtitle">A strategic deep dive into dusk-to-dawn mosquito mitigation infrastructure</p>
          <dl class="meta">
            <div><dt>Prepared for</dt><dd>You (Key Stakeholder)</dd></div>
            <div><dt>Prepared by</dt><dd>Strategy Pod, Rainbow Butterflies</dd></div>
            <div><dt>Fiscal period</dt><dd>Q4, every Q4, ongoing</dd></div>
          </dl>
          <p class="exec"><strong>Executive summary:</strong> Nets. We are going to talk about nets.</p>
        </div>

        <div v-else-if="slide === 1" class="grid-2">
          <div class="tiles">
            <div class="tile"><span>{{ facts.casesPerYear }}</span><small>malaria cases, {{ facts.deathsYear }}</small></div>
            <div class="tile"><span>{{ facts.deathsPerYear }}</span><small>deaths, {{ facts.deathsYear }}, mostly young children</small></div>
          </div>
          <figure class="donut-wrap">
            <div class="donut" :style="{ '--pct': africaPct }" role="img" :aria-label="`${facts.africaShare} of malaria deaths are in Africa`">
              <span>{{ facts.africaShare }}</span>
            </div>
            <figcaption>Share of deaths in Africa ({{ facts.whoSource }})</figcaption>
          </figure>
          <ul class="bullets">
            <li><strong>Threat actor:</strong> a parasite, distributed by infected Anopheles mosquitoes.</li>
            <li><strong>Peak engagement window:</strong> dusk to dawn.</li>
            <li><strong>Most at-risk segment:</strong> young children.</li>
          </ul>
        </div>

        <div v-else-if="slide === 2" class="solution">
          <ol class="flow" aria-label="Funding flow">
            <li><span>You</span><small>Key Stakeholder</small></li>
            <li><span>Against Malaria Foundation</span><small>receives 100% of the funds</small></li>
            <li><span>Nets</span><small>{{ facts.netCostLabel }} each</small></li>
            <li><span>≈ {{ facts.peoplePerNet }} people</span><small>per net, sleeping safer</small></li>
          </ol>
          <ul class="bullets">
            <li><strong>Unit economics:</strong> {{ facts.netCostLabel }} per long-lasting insecticide-treated net.</li>
            <li><strong>Capital allocation:</strong> {{ facts.publicDonationsToNets }} of public donations to the Against Malaria Foundation buy nets.</li>
            <li><strong>Governance:</strong> Rainbow Butterflies has zero touchpoints on the money. By design. We cannot even see it.</li>
          </ul>
        </div>

        <div v-else class="kpi">
          <div v-if="!unlocked" class="locked">
            <p class="lock-icon" aria-hidden="true">🔒</p>
            <p><strong>Access restricted.</strong> This slide requires stakeholder alignment. Complete one line on your Buzzword Bingo card to proceed.</p>
            <p class="progress-note">Squares marked: {{ markedCount }} / 16</p>
          </div>
          <template v-else>
            <div class="chart" role="img" :aria-label="`People protected by donation: ${tierBars.map(t => `$${t.dollars} protects about ${t.people}`).join(', ')}`">
              <p class="chart-title">People protected per donation tier</p>
              <div class="bars">
                <div v-for="t in tierBars" :key="t.dollars" class="bar-col">
                  <span class="bar-val">{{ t.people }} people</span>
                  <span class="bar" :style="{ height: `${t.pct}%` }" />
                </div>
              </div>
              <div class="bar-labels" aria-hidden="true">
                <span v-for="t in tierBars" :key="t.dollars">${{ t.dollars }}<small>{{ t.nets }} {{ t.nets === 1 ? 'net' : 'nets' }}</small></span>
              </div>
            </div>
            <div class="tiles small">
              <div class="tile"><span>{{ facts.fundraiserNets }}</span><small>nets funded by the AMI fundraiser (AMI is an AI)</small></div>
              <div class="tile"><span>{{ facts.fundraiserRaised }}</span><small>raised since {{ facts.fundraiserSince }}</small></div>
              <div class="tile"><span>{{ facts.livesSavedByTools }}</span><small>deaths prevented in {{ facts.deathsYear }} by malaria tools like nets (WHO)</small></div>
              <div class="tile"><span>{{ completedLines.length }}</span><small>bingo {{ completedLines.length === 1 ? 'line' : 'lines' }} achieved by you</small></div>
            </div>
            <a class="action-big" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">✅ Action Item: Fund nets. Owner: You. Due: EOD.</a>
          </template>
        </div>

        <p class="notes"><span>Speaker notes:</span> {{ current.notes }}</p>
      </section>

      <footer class="slide-foot">
        <div class="stepper">
          <button type="button" :disabled="slide === 0" aria-label="Previous slide" @click="prev">◀ Prev</button>
          <span class="pager">{{ slide + 1 }} / {{ slides.length }}</span>
          <button type="button" :disabled="slide === slides.length - 1" aria-label="Next slide" @click="next">Next ▶</button>
        </div>
        <a class="action" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Action item: fund nets ↗ <span>{{ fundraiserLabel }}</span></a>
      </footer>
    </div>

    <div v-if="banner" class="banner" role="status">
      <strong>BINGO:</strong> stakeholder alignment achieved. KPI slide unlocked.
      <button type="button" aria-label="Dismiss bingo banner" @click="banner = false">✕</button>
    </div>

    <section class="bingo" aria-labelledby="bingo-title">
      <h2 id="bingo-title">Buzzword Bingo <small>(mandatory engagement activity)</small></h2>
      <p class="bingo-sub">Mark a square whenever you hear it. Four in a row, column or diagonal achieves alignment.</p>
      <div class="board">
        <button
          v-for="(word, i) in board"
          :key="word"
          type="button"
          class="square"
          :class="{ on: marked[i], win: winning.has(i) }"
          :aria-pressed="marked[i] ? 'true' : 'false'"
          @click="toggle(i)"
        >{{ word }}</button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.corporate{position:relative;min-height:100dvh;overflow-x:hidden;padding:clamp(14px,4vw,40px) clamp(10px,3vw,40px) 130px;color:#1f3350;font-family:Calibri,'Segoe UI',Candara,'Trebuchet MS',system-ui,sans-serif;background:linear-gradient(180deg,#e9eef5,#c7d3e3)}
.deck,.bingo,.banner{max-width:960px;margin-left:auto;margin-right:auto}
.deck{background:#fff;border:1px solid #b9c6d8;box-shadow:0 10px 30px rgba(31,51,80,.18)}
.chrome{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 16px;background:#1f3350;color:#dbe6f5;font-size:.78rem}
.logo{color:#6fb3ff;font-size:1rem}
.conf{margin-left:auto;padding:2px 8px;border:1px solid #6fb3ff;color:#9fcbff;font-size:.65rem;letter-spacing:.08em}
.slide{min-height:380px;padding:clamp(16px,4vw,34px)}
.slide-title{margin:0 0 16px;padding-bottom:10px;border-bottom:4px solid #2f6fb7;font-size:clamp(1.4rem,5vw,2.3rem);line-height:1.1;color:#1f3350}
h1.slide-title{font-size:clamp(1.8rem,7vw,3rem)}
.subtitle{margin:0;font-size:clamp(1rem,3.6vw,1.25rem);color:#4a6283}
.meta{display:grid;gap:8px;margin:20px 0 0}
.meta div{display:flex;flex-wrap:wrap;gap:4px 10px}
.meta dt{min-width:110px;font-weight:700;color:#2f6fb7}
.meta dd{margin:0}
.exec{margin:22px 0 0;padding:12px 14px;background:#eaf2fc;border-left:5px solid #2f6fb7}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.grid-2 .bullets{grid-column:1/-1}
.tiles{display:grid;gap:10px}
.tiles.small{grid-template-columns:repeat(4,minmax(0,1fr));margin-top:14px}
.tile{display:grid;padding:12px;background:#f2f6fb;border-top:4px solid #2f6fb7}
.tile span{font-size:clamp(1.4rem,4.6vw,2rem);font-weight:700;color:#1f3350}
.tile small{font-size:.78rem;color:#4a6283;line-height:1.35}
.donut-wrap{margin:0;display:grid;justify-items:center;gap:8px}
.donut{display:grid;place-items:center;width:clamp(120px,32vw,170px);aspect-ratio:1;border-radius:50%;background:conic-gradient(#2f6fb7 calc(var(--pct) * 1%),#c7d3e3 0)}
.donut span{display:grid;place-items:center;width:62%;aspect-ratio:1;border-radius:50%;background:#fff;font-size:1.5rem;font-weight:700}
.donut-wrap figcaption{font-size:.75rem;color:#4a6283;text-align:center}
.bullets{margin:4px 0 0;padding-left:20px;line-height:1.6}
.bullets li::marker{color:#2f6fb7}
.flow{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0 0 16px;padding:0}
.flow li{position:relative;flex:1 1 140px;display:grid;padding:12px 14px;background:#1f3350;color:#fff;clip-path:polygon(0 0,calc(100% - 14px) 0,100% 50%,calc(100% - 14px) 100%,0 100%)}
.flow li:nth-child(2){background:#2f6fb7}.flow li:nth-child(3){background:#4d8ad0}.flow li:nth-child(4){background:#6fb3ff;color:#1f3350}
.flow span{font-weight:700}
.flow small{font-size:.72rem;opacity:.85}
.locked{display:grid;justify-items:center;gap:4px;padding:30px 16px;text-align:center;background:repeating-linear-gradient(45deg,#f2f6fb 0 12px,#e9eef5 12px 24px);border:2px dashed #b9c6d8}
.locked p{margin:0;max-width:440px}
.lock-icon{font-size:2.4rem}
.progress-note{font-size:.8rem;color:#4a6283}
.chart{padding:12px;border:1px solid #d7e0ec}
.chart-title{margin:0 0 8px;font-weight:700;font-size:.9rem}
.bars{display:flex;align-items:flex-end;gap:clamp(8px,3vw,24px);height:180px;padding:0 4px;border-bottom:2px solid #1f3350}
.bar-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}
.bar{width:100%;max-width:70px;background:linear-gradient(180deg,#6fb3ff,#2f6fb7);animation:grow .9s cubic-bezier(.2,.8,.2,1) both;transform-origin:bottom}
@keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.bar-val{font-size:clamp(.62rem,2.4vw,.8rem);font-weight:700;margin-bottom:4px;text-align:center}
.bar-labels{display:flex;gap:clamp(8px,3vw,24px);padding:6px 4px 0}
.bar-labels span{flex:1;display:grid;justify-items:center;min-width:0;font-weight:700;font-size:.85rem}
.bar-labels small{font-weight:400;font-size:.7rem;color:#4a6283}
.action-big{display:block;margin-top:16px;padding:14px 16px;background:#2e8b57;color:#fff;font-weight:700;font-size:clamp(1rem,3.8vw,1.2rem);text-decoration:none;text-align:center;border-radius:4px}
.notes{margin:20px 0 0;padding:10px 12px;background:#fdf8e4;border:1px solid #eadfa8;font-size:.82rem;font-style:italic;line-height:1.5;color:#5b5230}
.notes span{font-style:normal;font-weight:700}
.slide-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;border-top:1px solid #d7e0ec;background:#f2f6fb}
.stepper{display:flex;align-items:center;gap:8px}
.stepper button,.square,.banner button{font:inherit;cursor:pointer}
.stepper button{padding:8px 14px;border:1px solid #2f6fb7;background:#fff;color:#1f3350;border-radius:4px;font-weight:700}
.stepper button:disabled{opacity:.4;cursor:default}
.pager{font-size:.85rem;font-variant-numeric:tabular-nums}
.action{display:inline-flex;flex-wrap:wrap;gap:2px 8px;max-width:100%;color:#2f6fb7;font-weight:700;text-decoration:none}
.action span{font-weight:400;color:#4a6283;word-break:break-all}
.stepper button:focus-visible,.square:focus-visible,.action:focus-visible,.action-big:focus-visible,.banner button:focus-visible{outline:3px solid #f2a900;outline-offset:2px}
.banner{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px;padding:12px 16px;background:#f2a900;color:#1f3350;font-weight:700;box-shadow:0 6px 18px rgba(242,169,0,.4);animation:pop .5s cubic-bezier(.2,1.6,.4,1)}
.banner button{margin-left:auto;border:0;background:transparent;font-size:1rem;color:#1f3350}
@keyframes pop{from{transform:scale(.8);opacity:0}to{transform:none;opacity:1}}
.bingo{margin-top:18px;padding:clamp(14px,3vw,24px);background:#fff;border:1px solid #b9c6d8}
.bingo h2{margin:0;font-size:1.3rem}
.bingo h2 small{font-size:.75rem;font-weight:400;color:#4a6283}
.bingo-sub{margin:4px 0 12px;font-size:.82rem;color:#4a6283}
.board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.square{min-height:64px;padding:6px 4px;border:2px solid #c7d3e3;background:#f8fafd;color:#1f3350;font-size:clamp(.68rem,2.6vw,.9rem);font-weight:700;line-height:1.15;overflow-wrap:anywhere;border-radius:4px;transition:background .15s,transform .15s}
.square:hover{border-color:#2f6fb7}
.square.on{background:#2f6fb7;border-color:#1f3350;color:#fff;transform:scale(.97)}
.square.win{background:#f2a900;border-color:#b07a00;color:#1f3350}
@media(max-width:640px){.grid-2{grid-template-columns:1fr}.tiles.small{grid-template-columns:repeat(2,minmax(0,1fr))}.conf{margin-left:0}}
@media(prefers-reduced-motion:reduce){
  .corporate *{animation:none!important;transition:none!important}
}
</style>
