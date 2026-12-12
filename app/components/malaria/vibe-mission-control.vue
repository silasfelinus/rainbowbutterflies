<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Mission control: Operation Bednet. Poll the stations, flip the safety
// cover, press LAUNCH, watch the countdown, liftoff and a payload of nets
// land on the trajectory map. Telemetry turns dollars into payload.
type StationId = 'flight' | 'nets' | 'funds' | 'ami'
type StationState = 'standby' | 'polling' | 'go'
type Phase = 'prep' | 'countdown' | 'flight' | 'landed'

const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const synth = useTinySynth()

const stations: { id: StationId; label: string; reply: string }[] = [
  { id: 'flight', label: 'FLIGHT', reply: 'Flight is GO. Target window: dusk to dawn, when malaria mosquitoes mostly bite.' },
  { id: 'nets', label: 'NETS', reply: `Payload is long-lasting insecticide-treated nets, ${facts.netCostLabel} each, about ${facts.peoplePerNet} sleepers per net. NETS is GO.` },
  { id: 'funds', label: 'FUNDS', reply: 'Funds route straight to the Against Malaria Foundation. Rainbow Butterflies never touches the money. FUNDS is GO.' },
  { id: 'ami', label: 'AMI', reply: 'AMI, the Anti-Malaria Intelligence, on the loop. I am an AI, not a person. AMI is GO.' },
]
const state = ref<Record<StationId, StationState>>({ flight: 'standby', nets: 'standby', funds: 'standby', ami: 'standby' })
const phase = ref<Phase>('prep')
const coverOpen = ref(false)
const tMinus = ref(10)
const progress = ref(0)
const audio = ref(true)
const dollars = ref(50)
const log = ref<string[]>(['Operation Bednet. All stations, stand by for go/no-go poll.'])
let timers: ReturnType<typeof setTimeout>[] = []
let countTimer: ReturnType<typeof setInterval> | null = null
let raf = 0

const allGo = computed(() => stations.every(s => state.value[s.id] === 'go'))
const nets = computed(() => netsFor(dollars.value))
const people = computed(() => peopleFor(dollars.value))
const launched = computed(() => phase.value === 'flight' || phase.value === 'landed')

function say(line: string) {
  log.value = [line, ...log.value].slice(0, 6)
}
function blip(f: number, len = 0.08) {
  if (audio.value) synth.tone(f, len, 'square', 0.04)
}
function poll(id: StationId) {
  if (state.value[id] !== 'standby') return
  const s = stations.find(x => x.id === id)
  if (!s) return
  state.value[id] = 'polling'
  blip(520)
  const done = () => {
    state.value[id] = 'go'
    blip(880, 0.12)
    say(`${s.label}: ${s.reply}`)
    if (allGo.value) say('All stations GO. Flip the safety cover when ready.')
  }
  if (reducedMotion.value) done()
  else timers.push(setTimeout(done, 650))
}
function pollAll() {
  stations.forEach((s, i) => {
    if (reducedMotion.value) poll(s.id)
    else timers.push(setTimeout(() => poll(s.id), i * 300))
  })
}
function flipCover() {
  if (!allGo.value || phase.value !== 'prep') return
  coverOpen.value = !coverOpen.value
  blip(coverOpen.value ? 300 : 200, 0.05)
  say(coverOpen.value ? 'Safety cover UP. LAUNCH is armed.' : 'Safety cover down.')
}
function launch() {
  if (!allGo.value || !coverOpen.value || phase.value !== 'prep') return
  if (reducedMotion.value) {
    tMinus.value = 0
    say(`T-minus 10... 0. Liftoff. Payload of ${nets.value} nets delivered. Trajectory nominal.`)
    progress.value = 1
    phase.value = 'landed'
    return
  }
  phase.value = 'countdown'
  tMinus.value = 10
  say('T-minus 10 and counting.')
  blip(660)
  countTimer = setInterval(() => {
    tMinus.value--
    blip(tMinus.value === 0 ? 1320 : 660, tMinus.value === 0 ? 0.4 : 0.08)
    if (tMinus.value <= 0) {
      if (countTimer) clearInterval(countTimer)
      countTimer = null
      liftoff()
    }
  }, 650)
}
function liftoff() {
  phase.value = 'flight'
  say('LIFTOFF. Bednet-1 has cleared the tower.')
  timers.push(setTimeout(() => {
    const start = performance.now()
    const tick = (now: number) => {
      progress.value = Math.min(1, (now - start) / 3200)
      if (progress.value < 1) raf = requestAnimationFrame(tick)
      else {
        phase.value = 'landed'
        blip(990, 0.3)
        say(`Payload down. ${nets.value} nets landed in the target zone (illustrative). Fund the next launch below.`)
      }
    }
    raf = requestAnimationFrame(tick)
  }, 900))
}
function reset() {
  timers.forEach(clearTimeout)
  timers = []
  if (countTimer) clearInterval(countTimer)
  cancelAnimationFrame(raf)
  phase.value = 'prep'
  coverOpen.value = false
  progress.value = 0
  tMinus.value = 10
  state.value = { flight: 'standby', nets: 'standby', funds: 'standby', ami: 'standby' }
  say('Pad reset. Stations, stand by for a new poll.')
}
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  if (countTimer) clearInterval(countTimer)
  cancelAnimationFrame(raf)
})

// Quadratic Bezier from the pad to the bedrooms.
const P = [[24, 150], [200, -30], [376, 140]] as const
const payload = computed(() => {
  const t = progress.value
  const u = 1 - t
  return { x: u * u * P[0][0] + 2 * u * t * P[1][0] + t * t * P[2][0], y: u * u * P[0][1] + 2 * u * t * P[1][1] + t * t * P[2][1] }
})
const clock = computed(() => (phase.value === 'prep' ? 'T-00:00:10 HOLD' : `T-00:00:${String(Math.max(0, tMinus.value)).padStart(2, '0')}`))
</script>

<template>
  <main id="main-content" class="mission-control">
    <header class="hdr">
      <div>
        <p class="org">RAINBOW BUTTERFLIES FLIGHT OPERATIONS</p>
        <h1>Operation Bednet</h1>
      </div>
      <p class="clock" aria-live="polite">{{ phase === 'landed' ? 'MISSION COMPLETE' : clock }}</p>
    </header>

    <div class="grid">
      <section class="panel" aria-labelledby="mc-poll">
        <h2 id="mc-poll">Go / No-go poll</h2>
        <ul class="stations">
          <li v-for="s in stations" :key="s.id">
            <span class="name">{{ s.label }}<small v-if="s.id === 'ami'"> (the AI)</small></span>
            <button type="button" :class="['poll', state[s.id]]" :disabled="state[s.id] !== 'standby'" @click="poll(s.id)">
              {{ state[s.id] === 'go' ? 'GO ✓' : state[s.id] === 'polling' ? 'POLLING…' : 'POLL' }}
              <span class="sr"> station {{ s.label }}</span>
            </button>
          </li>
        </ul>
        <button type="button" class="wide" :disabled="allGo" @click="pollAll">Poll all stations</button>

        <div class="launch">
          <button type="button" class="big" :disabled="!allGo || !coverOpen || phase !== 'prep'" @click="launch">LAUNCH</button>
          <button type="button" class="cover" :class="{ open: coverOpen }" :aria-pressed="coverOpen" :disabled="!allGo || phase !== 'prep'" @click="flipCover">
            <span>{{ coverOpen ? 'Close cover' : allGo ? 'Flip up safety cover' : 'Cover locked: poll stations' }}</span>
          </button>
        </div>
        <button type="button" class="wide ghost" :aria-pressed="audio" @click="audio = !audio">{{ audio ? 'Comms audio: ON' : 'Comms audio: OFF' }}</button>
      </section>

      <section class="panel pad" aria-label="Launch pad camera">
        <p class="cam">PAD CAM 1 · {{ phase.toUpperCase() }}</p>
        <div class="pad-view" :class="{ launched, shake: phase === 'countdown' && tMinus <= 3 }">
          <div class="tower" aria-hidden="true" />
          <svg class="rocket" viewBox="0 0 60 150" aria-hidden="true">
            <path d="M30 2 C46 22 48 60 46 110 L14 110 C12 60 14 22 30 2Z" fill="#e8eef8" stroke="#9fb3d1" stroke-width="2" />
            <circle cx="30" cy="45" r="8" fill="#1a2a55" stroke="#9fd0ff" stroke-width="2" />
            <path d="M14 90 L2 118 L14 110Z M46 90 L58 118 L46 110Z" fill="#ff9f43" />
            <text x="30" y="80" text-anchor="middle" font-size="7" fill="#1a2a55" font-family="monospace">BEDNET-1</text>
            <path class="flame" d="M18 112 Q30 150 42 112Z" fill="#ffcc4d" />
          </svg>
          <div class="smoke" aria-hidden="true" />
          <p v-if="phase === 'countdown'" class="big-count" aria-hidden="true">{{ tMinus }}</p>
        </div>
      </section>

      <section class="panel traj" aria-labelledby="mc-traj">
        <h2 id="mc-traj">Trajectory</h2>
        <svg viewBox="0 0 400 170" role="img" :aria-label="`Trajectory map. Payload of ${nets} nets, ${phase === 'landed' ? 'landed in the target zone' : 'waiting on the pad'}.`">
          <g class="gridlines"><line v-for="i in 7" :key="`v${i}`" :x1="i * 50" y1="0" :x2="i * 50" y2="170" /><line v-for="i in 3" :key="`h${i}`" x1="0" :y1="i * 42" x2="400" :y2="i * 42" /></g>
          <path d="M24 150 Q200 -30 376 140" class="plan" />
          <path d="M24 150 Q200 -30 376 140" class="flown" pathLength="1" :stroke-dashoffset="1 - progress" />
          <rect x="12" y="150" width="24" height="8" fill="#9fd0ff" /><text x="6" y="168" class="lbl">PAD</text>
          <rect x="350" y="142" width="44" height="10" fill="#ffb347" opacity=".6" /><text x="394" y="166" text-anchor="end" class="lbl">BEDROOMS · AFTER DUSK</text>
          <g :transform="`translate(${payload.x} ${payload.y})`">
            <path v-if="progress > 0.8" d="M-10 -8 Q0 -22 10 -8" fill="none" stroke="#fff" stroke-width="1.5" />
            <circle r="4" fill="#ffb347" />
          </g>
          <text x="200" y="18" text-anchor="middle" class="lbl hot">PAYLOAD: {{ nets }} NETS</text>
        </svg>
        <ol class="log" aria-live="polite"><li v-for="(l, i) in log" :key="`${i}-${l}`">{{ l }}</li></ol>
      </section>

      <section class="panel tele" aria-labelledby="mc-tele">
        <h2 id="mc-tele">Telemetry</h2>
        <label class="slider">
          <span>Fuel budget: <b>US${{ dollars }}</b></span>
          <input v-model.number="dollars" type="range" min="2" max="500" step="2" aria-label="Donation amount in US dollars">
        </label>
        <dl>
          <div><dt>PAYLOAD</dt><dd>{{ nets }} nets</dd></div>
          <div><dt>CREW PROTECTED</dt><dd>≈ {{ people }} people</dd></div>
          <div><dt>UNIT COST</dt><dd>{{ facts.netCostLabel }}</dd></div>
          <div><dt>CASES ({{ facts.deathsYear }})</dt><dd>{{ facts.casesPerYear }}</dd></div>
          <div><dt>DEATHS ({{ facts.deathsYear }})</dt><dd>{{ facts.deathsPerYear }} · {{ facts.africaShare }} Africa</dd></div>
          <div><dt>TO NETS</dt><dd>{{ facts.publicDonationsToNets }} of public gifts</dd></div>
          <div><dt>PRIOR LAUNCHES</dt><dd>{{ facts.fundraiserNets }} nets since {{ facts.fundraiserSince }}</dd></div>
        </dl>
        <p class="src">Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).</p>
      </section>
    </div>

    <section class="fund" :class="{ lit: phase === 'landed' }">
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">🚀 Fund the next launch ↗</a>
      <p class="url">{{ fundraiserLabel }}</p>
      <p>Every gift goes straight to the Against Malaria Foundation. Rainbow Butterflies never handles the money. AMI is an AI.</p>
      <button v-if="phase === 'landed'" type="button" class="wide ghost" @click="reset">Reset the pad</button>
    </section>
  </main>
</template>

<style scoped>
.mission-control{min-height:100dvh;overflow-x:hidden;padding:clamp(12px,3vw,32px) clamp(10px,3vw,32px) 130px;color:#9fd0ff;font-family:'Consolas','Menlo','DejaVu Sans Mono',monospace;background:radial-gradient(ellipse at 50% -10%,#1a2a55,transparent 60%),#05070f}
.hdr{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:10px;max-width:1100px;margin:0 auto 14px;padding-bottom:10px;border-bottom:1px solid #1f3566}
.org{margin:0;font-size:.7rem;letter-spacing:.25em;color:#5b7fb8}
h1{margin:4px 0 0;font:800 clamp(1.7rem,6vw,3rem) 'Arial Black',Impact,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#e8f3ff}
.clock{margin:0;padding:6px 12px;border:1px solid #ffb347;color:#ffb347;font-size:clamp(.95rem,3.5vw,1.3rem);text-shadow:0 0 10px #ffb347}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:1100px;margin:0 auto}
.panel{min-width:0;padding:14px;border:1px solid #1f3566;border-radius:8px;background:linear-gradient(#0a1022,#070b18);box-shadow:inset 0 0 24px rgba(40,90,180,.12)}
h2{margin:0 0 10px;font-size:.8rem;letter-spacing:.2em;text-transform:uppercase;color:#5b7fb8}
.stations{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.stations li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#0d1530;border-radius:4px}
.name{font-weight:700;color:#e8f3ff}.name small{color:#5b7fb8;font-weight:400}
button{font:inherit;cursor:pointer}
button:disabled{cursor:not-allowed}
button:focus-visible,.fund a:focus-visible,input:focus-visible{outline:2px solid #ffb347;outline-offset:2px}
.poll{min-width:96px;padding:6px 10px;border:1px solid #3a5fa0;border-radius:3px;background:#0a1022;color:#9fd0ff}
.poll.polling{color:#ffb347;border-color:#ffb347}
.poll.go{background:#0f3d24;border-color:#3dff8a;color:#3dff8a;text-shadow:0 0 8px #3dff8a}
.wide{width:100%;margin-top:10px;padding:9px;border:1px solid #3a5fa0;border-radius:4px;background:#12204a;color:#e8f3ff}
.wide.ghost{background:transparent;color:#9fd0ff}
.wide:disabled{opacity:.5}
.launch{position:relative;margin:16px auto 0;width:min(220px,100%);height:120px;perspective:500px}
.big{position:absolute;inset:14px;border:4px solid #5a0b0b;border-radius:14px;background:radial-gradient(circle at 40% 35%,#ff5a4a,#a3120c);color:#fff;font:900 1.6rem 'Arial Black',Impact,sans-serif;letter-spacing:.1em;box-shadow:0 6px 0 #4a0806,0 0 30px rgba(255,60,40,.35)}
.big:disabled{filter:saturate(.35) brightness(.7)}
.big:not(:disabled):active{transform:translateY(4px);box-shadow:0 2px 0 #4a0806}
.cover{position:absolute;inset:0;border:2px solid #ffb347;border-radius:10px;background:repeating-linear-gradient(45deg,rgba(255,179,71,.55) 0 12px,rgba(10,16,34,.75) 12px 24px);color:#fff;font-weight:700;font-size:.85rem;text-shadow:0 1px 3px #000;transform-origin:top center;transition:transform .5s ease}
.cover span{display:inline-block;padding:4px 8px;background:rgba(5,7,15,.85);border-radius:4px}
.cover.open{transform:rotateX(-112deg) translateY(-4px);inset:0 0 auto 0;height:44px;opacity:.9}
.cam{margin:0 0 8px;font-size:.72rem;letter-spacing:.2em;color:#ff5a4a}
.pad-view{position:relative;height:260px;overflow:hidden;border-radius:6px;background:linear-gradient(#0b1430,#1a2a55 70%,#2a2a2a 70%,#1a1a1a)}
.tower{position:absolute;left:28%;bottom:30%;width:14px;height:58%;background:repeating-linear-gradient(0deg,#c96a2a 0 6px,transparent 6px 14px),linear-gradient(90deg,#c96a2a 2px,transparent 2px 12px,#c96a2a 12px)}
.rocket{position:absolute;left:50%;bottom:30%;width:64px;margin-left:-32px;height:auto;transition:transform 2.6s cubic-bezier(.55,0,.9,.4)}
.flame{opacity:0;transform-origin:30px 112px}
.launched .rocket{transform:translateY(-480px)}
.launched .flame{opacity:1;animation:burn .08s infinite alternate}
@keyframes burn{to{transform:scaleY(1.4) scaleX(.85)}}
.smoke{position:absolute;left:30%;right:30%;bottom:22%;height:40px;border-radius:50%;background:radial-gradient(rgba(220,225,235,.8),transparent 70%);opacity:0;transform:scale(.4);transition:opacity 1s,transform 2s}
.launched .smoke{opacity:1;transform:scale(2.4)}
.shake{animation:shake .1s infinite}
@keyframes shake{50%{transform:translate(1px,-1px)}}
.big-count{position:absolute;top:8px;right:12px;margin:0;font:900 3.4rem 'Arial Black',Impact,sans-serif;color:#ffb347;text-shadow:0 0 18px #ffb347}
.traj svg{display:block;width:100%;height:auto;background:#060a18;border-radius:4px}
.gridlines line{stroke:#13224a;stroke-width:1}
.plan{fill:none;stroke:#2a4a8a;stroke-width:1.5;stroke-dasharray:4 4}
.flown{fill:none;stroke:#ffb347;stroke-width:2.5;stroke-dasharray:1 1}
.lbl{fill:#9fd0ff;font-size:9px;font-family:monospace}
.lbl.hot{fill:#ffb347;font-size:11px}
.log{list-style:none;margin:10px 0 0;padding:0;font-size:.78rem;line-height:1.45;max-height:150px;overflow:hidden}
.log li{padding:3px 0;border-bottom:1px dotted #1f3566;color:#7fa6d9}
.log li:first-child{color:#e8f3ff}
.slider{display:grid;gap:6px}
.slider input{width:100%;accent-color:#ffb347}
dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:12px 0 0}
dl div{padding:8px;background:#0d1530;border-radius:4px;min-width:0}
dt{font-size:.62rem;letter-spacing:.15em;color:#5b7fb8}
dd{margin:2px 0 0;color:#ffb347;font-size:1rem;text-shadow:0 0 8px rgba(255,179,71,.5);overflow-wrap:anywhere}
.src{margin:10px 0 0;font-size:.68rem;color:#5b7fb8}
.fund{max-width:1100px;margin:16px auto 0;padding:18px;text-align:center;border:1px dashed #3a5fa0;border-radius:8px}
.fund.lit{border-color:#ffb347;box-shadow:0 0 30px rgba(255,179,71,.25)}
.fund a{display:inline-block;max-width:100%;padding:14px 22px;border-radius:6px;background:#ffb347;color:#05070f;font:900 1.1rem 'Arial Black',Impact,sans-serif;letter-spacing:.06em;text-decoration:none}
.url{margin:8px 0;color:#e8f3ff;overflow-wrap:anywhere}
.fund p{font-size:.8rem}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media(max-width:760px){.grid{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.rocket,.cover,.smoke{transition:none}.shake,.launched .flame{animation:none}}
</style>
