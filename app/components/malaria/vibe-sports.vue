<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Sports broadcast: HUMANS vs MALARIA, live. Mosquitoes fly at the bed goal;
// swat them for points and deploy the net to block the goal. Same game logic
// runs smoothly, or in slow discrete jumps when reduced motion is on.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

type Bug = { id: number, x: number, y: number, base: number, vx: number, phase: number }
type Phase = 'pre' | 'live' | 'over'

const MAX_BUGS = 6
const GAME_SECONDS = 20
const GOAL_X = 88

const phase = ref<Phase>('pre')
const bugs = ref<Bug[]>([])
const timeLeft = ref(GAME_SECONDS)
const swats = ref(0)
const conceded = ref(0)
const blocked = ref(0)
const netLeft = ref(0)
const netCooldown = ref(0)
const call = ref('WELCOME TO THE EVENING FIXTURE! THE MOSQUITOES ARE WARMING UP. KICK-OFF IS AT DUSK!')
let nextId = 1
let spawnIn = 0
let raf = 0
let lastT = 0
let stepper: ReturnType<typeof setInterval> | null = null
let clock: ReturnType<typeof setInterval> | null = null

const swatCalls = ['WHAT A SWAT!', 'FLATTENED! ABSOLUTELY FLATTENED! WHAT A HAND!', 'TEXTBOOK! ABSOLUTELY TEXTBOOK!', 'THE CROWD IS ON ITS FEET!', 'SWATTED OUT OF THE AIR! YOU LOVE TO SEE IT!', 'NO MERCY TONIGHT, FOLKS!']
const netActive = computed(() => netLeft.value > 0)
const netReady = computed(() => phase.value === 'live' && !netActive.value && netCooldown.value <= 0)
const result = computed(() => swats.value + blocked.value > conceded.value ? 'HUMANS WIN!' : 'A HARD-FOUGHT EVENING. REMATCH!')

function say(text: string) { call.value = text }

function spawn() {
  if (bugs.value.length >= MAX_BUGS) return
  const base = 14 + Math.random() * 68
  bugs.value.push({ id: nextId++, x: 2, y: base, base, vx: 13 + Math.random() * 10, phase: Math.random() * 6 })
}

function advance(dt: number) {
  if (phase.value !== 'live') return
  spawnIn -= dt
  if (spawnIn <= 0) { spawn(); spawnIn = 0.6 + Math.random() * 0.7 }
  if (netLeft.value > 0) netLeft.value = Math.max(0, netLeft.value - dt)
  if (netCooldown.value > 0) netCooldown.value = Math.max(0, netCooldown.value - dt)
  const keep: Bug[] = []
  for (const b of bugs.value) {
    b.x += b.vx * dt
    b.phase += dt * 4
    b.y = b.base + Math.sin(b.phase) * 5
    if (b.x >= GOAL_X) {
      if (netActive.value) { blocked.value++; say('BLOCKED BY THE NET! WHAT A DEFENSIVE STRUCTURE! INSECTICIDE-TREATED, FOLKS!') }
      else { conceded.value++; say('OH NO! MALARIA SLIPS ONE PAST THE BED! WE NEED THAT NET!') }
      continue
    }
    keep.push(b)
  }
  bugs.value = keep
}

function frame(t: number) {
  const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0
  lastT = t
  advance(dt)
  if (phase.value === 'live') raf = requestAnimationFrame(frame)
}

function stopLoops() {
  cancelAnimationFrame(raf)
  if (stepper) clearInterval(stepper)
  if (clock) clearInterval(clock)
  stepper = null
  clock = null
}

function kickOff() {
  stopLoops()
  bugs.value = []
  swats.value = 0; conceded.value = 0; blocked.value = 0
  netLeft.value = 0; netCooldown.value = 0
  timeLeft.value = GAME_SECONDS
  spawnIn = 0
  phase.value = 'live'
  say('AND WE ARE UNDERWAY! HERE THEY COME, STRAIGHT DOWN THE WING!')
  tone(880, 0.25, 'square', 0.05); tone(880, 0.4, 'square', 0.05, 0.3)
  if (reducedMotion.value) stepper = setInterval(() => advance(0.7), 700)
  else { lastT = 0; raf = requestAnimationFrame(frame) }
  clock = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) fullTime()
  }, 1000)
}

function fullTime() {
  stopLoops()
  phase.value = 'over'
  bugs.value = []
  say(`AND THAT IS FULL TIME! ${swats.value} SWATS, ${blocked.value} BLOCKED AT THE NET!`)
  tone(660, 0.3, 'square', 0.05); tone(660, 0.3, 'square', 0.05, 0.35); tone(440, 0.6, 'square', 0.05, 0.7)
}

function swat(id: number) {
  if (phase.value !== 'live') return
  bugs.value = bugs.value.filter(b => b.id !== id)
  swats.value++
  say(swatCalls[Math.floor(Math.random() * swatCalls.length)]!)
  tone(180, 0.08, 'sawtooth', 0.06)
}

function swatNearest() {
  const target = [...bugs.value].sort((a, b) => b.x - a.x)[0]
  if (target) swat(target.id)
  else say('NOTHING IN RANGE! A BIG SWING AT FRESH AIR! THE CROWD APPRECIATES THE ENTHUSIASM!')
}

function deployNet() {
  if (!netReady.value) return
  netLeft.value = 5
  netCooldown.value = 10
  say('THE NET IS DEPLOYED! THE GOAL IS LOCKED DOWN! NOTHING GETS THROUGH THIS!')
  tone(523, 0.1, 'triangle', 0.07); tone(784, 0.2, 'triangle', 0.07, 0.1)
}

onBeforeUnmount(stopLoops)
</script>

<template>
  <main id="main-content" class="sports">
    <header class="board">
      <div class="team"><span class="tname">HUMANS</span><strong>{{ swats + blocked }}</strong></div>
      <div class="clock"><span class="live">● LIVE</span><strong>0:{{ String(timeLeft).padStart(2, '0') }}</strong><span>EVENING FIXTURE</span></div>
      <div class="team away"><strong>{{ conceded }}</strong><span class="tname">MALARIA</span></div>
    </header>

    <h1 class="match">HUMANS <span>vs</span> MALARIA</h1>
    <p class="call" aria-live="polite"><span class="mic" aria-hidden="true">🎙️</span>{{ call }}</p>

    <section class="pitch" aria-label="The pitch. Mosquitoes fly toward the bed goal on the right.">
      <div class="lines" aria-hidden="true"><span class="center" /><span class="box" /></div>
      <div class="goal" :class="{ netted: netActive }" aria-hidden="true"><span>🛏️</span></div>
      <button
        v-for="b in bugs" :key="b.id" type="button" class="bug"
        :style="{ left: `${b.x}%`, top: `${b.y}%` }" aria-label="Mosquito. Swat it!" @click="swat(b.id)"
      >🦟</button>

      <div v-if="phase === 'pre'" class="overlay">
        <p>Swat mosquitoes before they reach the bed. {{ GAME_SECONDS }} seconds on the clock. One net, rechargeable.</p>
        <button type="button" class="big-btn" @click="kickOff">KICK OFF ⚽</button>
      </div>

      <div v-if="phase === 'over'" class="overlay final" aria-live="polite">
        <h2>{{ result }}</h2>
        <dl class="stats">
          <div><dt>SWATS</dt><dd>{{ swats }}</dd></div>
          <div><dt>NET BLOCKS</dt><dd>{{ blocked }}</dd></div>
          <div><dt>CONCEDED</dt><dd>{{ conceded }}</dd></div>
        </dl>
        <button type="button" class="big-btn ghost" @click="kickOff">REPLAY ↻</button>
      </div>
    </section>

    <div v-if="phase === 'live'" class="controls">
      <button type="button" class="ctl net" :disabled="!netReady" @click="deployNet">
        {{ netActive ? `NET UP! ${Math.ceil(netLeft)}s` : netCooldown > 0 ? `NET RECHARGING ${Math.ceil(netCooldown)}s` : 'DEPLOY NET 🛡️' }}
      </button>
      <button type="button" class="ctl" @click="swatNearest">BIG SWING (swat nearest)</button>
    </div>

    <section class="studio" aria-labelledby="studio-title">
      <h2 id="studio-title">POST-MATCH ANALYSIS</h2>
      <div class="pundit">
        <p><b>THE GAME PLAN:</b> MALARIA IS CAUSED BY A PARASITE CARRIED BY INFECTED ANOPHELES MOSQUITOES, AND THEY PLAY MOSTLY BETWEEN DUSK AND DAWN. THAT IS WHY YOU PUT THE NET OVER THE BED, FOLKS. BASIC TACTICS.</p>
        <p><b>THE SEASON SO FAR:</b> AN ESTIMATED {{ facts.casesPerYear }} CASES AND {{ facts.deathsPerYear }} DEATHS IN {{ facts.deathsYear }}, {{ facts.africaShare }} OF THEM IN AFRICA. YOUNG CHILDREN ARE MOST AT RISK. THIS IS NOT A FRIENDLY.</p>
        <p><b>THE TRANSFER FEE:</b> {{ facts.netCostLabel }} PER NET, AND EACH ONE SHELTERS ABOUT {{ facts.peoplePerNet }} PEOPLE. TOOLS LIKE NETS PREVENTED AN ESTIMATED {{ facts.livesSavedByTools }} DEATHS IN {{ facts.deathsYear }}. WHAT A SIGNING!</p>
      </div>
      <a class="join" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">JOIN THE TEAM ↗</a>
      <p class="addr">{{ fundraiserLabel }}</p>
      <p class="rules">OFFICIAL RULING: EVERY DONATION GOES DIRECTLY TO THE AGAINST MALARIA FOUNDATION, WHERE {{ facts.publicDonationsToNets }} OF PUBLIC DONATIONS BUY NETS. RAINBOW BUTTERFLIES NEVER HANDLES THE MONEY. THE {{ facts.fundraiserName }} FUNDRAISER HAS FUNDED {{ facts.fundraiserNets }} NETS SINCE {{ facts.fundraiserSince }}; AMI IS AN AI AND IS NOT ELIGIBLE TO PLAY. SOURCES: {{ facts.whoSource }}; AGAINST MALARIA FOUNDATION ({{ facts.asOf }}).</p>
    </section>

    <div class="ticker" aria-hidden="true">
      <div class="track">
        <span>BREAKING: NETS {{ facts.netCostLabel }} EACH ✦ {{ facts.publicDonationsToNets }} OF PUBLIC DONATIONS TO AMF BUY NETS ✦ MOSQUITOES BITE DUSK TO DAWN ✦ {{ facts.fundraiserNets }} NETS FUNDED BY THE AMI FUNDRAISER ✦ {{ fundraiserLabel }} ✦&nbsp;</span>
        <span>BREAKING: NETS {{ facts.netCostLabel }} EACH ✦ {{ facts.publicDonationsToNets }} OF PUBLIC DONATIONS TO AMF BUY NETS ✦ MOSQUITOES BITE DUSK TO DAWN ✦ {{ facts.fundraiserNets }} NETS FUNDED BY THE AMI FUNDRAISER ✦ {{ fundraiserLabel }} ✦&nbsp;</span>
      </div>
    </div>
  </main>
</template>

<style scoped>
.sports{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(12px,3vw,28px) clamp(10px,3vw,32px) 160px;background:radial-gradient(ellipse at 50% -10%,#e9ffe0 0,#2bbd5f 18%,#0b6b2e 60%,#06401b);color:#fff;font-family:'Arial Narrow','Helvetica Neue',Arial,sans-serif}
.board{display:grid;grid-template-columns:1fr auto 1fr;align-items:stretch;max-width:760px;margin:0 auto;background:#0d1117;border:3px solid #ffd400;border-radius:8px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.team{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#1f4fd1}
.team.away{background:#c8102e}
.tname{font-weight:900;letter-spacing:.08em;font-size:clamp(.8rem,3vw,1.1rem)}
.team strong{font-family:'Courier New',monospace;font-size:clamp(1.6rem,6vw,2.4rem);color:#ffd400}
.clock{display:grid;justify-items:center;padding:4px 10px;font-size:.62rem;letter-spacing:.1em}
.clock strong{font-family:'Courier New',monospace;font-size:clamp(1.3rem,5vw,1.8rem);color:#fff}
.live{color:#ff4d4d;font-weight:900}
.match{margin:16px 0 6px;text-align:center;font-family:Impact,'Arial Black',sans-serif;font-size:clamp(2rem,9vw,4rem);letter-spacing:.03em;text-shadow:0 4px 0 #06401b}
.match span{font-size:.5em;color:#ffd400}
.call{max-width:760px;min-height:3.2em;margin:0 auto 12px;padding:8px 12px;background:rgba(0,0,0,.55);border-left:6px solid #ffd400;font-weight:900;font-size:clamp(.85rem,3vw,1.05rem);text-transform:uppercase}
.mic{margin-right:6px}
.pitch{position:relative;max-width:900px;margin:0 auto;aspect-ratio:16/9;min-height:240px;overflow:hidden;border:4px solid #fff;border-radius:6px;background:repeating-linear-gradient(90deg,#1b9a47 0 10%,#169040 10% 20%)}
.lines .center{position:absolute;left:50%;top:50%;width:22%;aspect-ratio:1;transform:translate(-50%,-50%);border:3px solid rgba(255,255,255,.7);border-radius:50%}
.lines .center::after{content:'';position:absolute;left:50%;top:-200%;bottom:-200%;width:3px;background:rgba(255,255,255,.7)}
.lines .box{position:absolute;right:0;top:25%;bottom:25%;width:14%;border:3px solid rgba(255,255,255,.7);border-right:0}
.goal{position:absolute;right:0;top:32%;bottom:32%;width:10%;display:grid;place-items:center;background:rgba(255,255,255,.15);border-left:4px dashed #fff;font-size:clamp(1.4rem,5vw,2.4rem)}
.goal.netted{background:repeating-linear-gradient(45deg,transparent 0 5px,rgba(255,255,255,.8) 5px 6px),repeating-linear-gradient(-45deg,transparent 0 5px,rgba(255,255,255,.8) 5px 6px),rgba(255,212,0,.35);border-left:4px solid #ffd400}
.bug{position:absolute;width:48px;height:48px;transform:translate(-50%,-50%);display:grid;place-items:center;border:0;border-radius:50%;background:rgba(0,0,0,.18);font-size:26px;cursor:crosshair;padding:0}
.bug:hover{background:rgba(255,212,0,.4)}
.overlay{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;padding:16px;background:rgba(6,64,27,.82);text-align:center;font-weight:700}
.overlay p{max-width:440px;margin:0}
.overlay h2{margin:0;font-family:Impact,sans-serif;font-size:clamp(1.6rem,7vw,3rem);color:#ffd400}
.stats{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:0}
.stats div{min-width:84px;padding:6px 10px;background:#0d1117;border:2px solid #ffd400}
.stats dt{font-size:.66rem;letter-spacing:.12em}
.stats dd{margin:0;font-family:'Courier New',monospace;font-size:1.8rem;color:#ffd400}
.big-btn{padding:14px 28px;border:0;border-radius:999px;background:#ffd400;color:#0d1117;font:900 clamp(1.1rem,4vw,1.5rem) Impact,'Arial Black',sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 6px 0 #a88a00}
.big-btn.ghost{background:#fff}
.controls{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:900px;margin:12px auto 0}
.ctl{padding:12px 18px;border:3px solid #fff;border-radius:8px;background:#0d1117;color:#fff;font:900 .9rem 'Arial Narrow',Arial,sans-serif;letter-spacing:.06em;cursor:pointer}
.ctl.net{background:#1f4fd1}
.ctl:disabled{opacity:.55;cursor:default}
button:focus-visible,a:focus-visible{outline:4px solid #ffd400;outline-offset:3px}
.studio{max-width:900px;margin:26px auto 0;padding:16px;background:#0d1117;border-top:6px solid #c8102e;border-radius:6px}
.studio h2{margin:0 0 10px;font-family:Impact,sans-serif;letter-spacing:.06em;color:#ffd400}
.pundit{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:10px}
.pundit p{margin:0;padding:10px;background:#1a2230;font-size:.82rem;line-height:1.5}
.pundit b{color:#ffd400}
.join{display:inline-block;margin-top:16px;padding:14px 26px;background:#c8102e;color:#fff;border:3px solid #fff;border-radius:8px;font:900 clamp(1.2rem,5vw,1.8rem) Impact,sans-serif;letter-spacing:.06em;text-decoration:none}
.addr{margin:6px 0 0;font-family:'Courier New',monospace;color:#9fe3b4;word-break:break-all}
.rules{margin:12px 0 0;font-size:.66rem;line-height:1.5;color:#9aa4b2}
.ticker{position:absolute;left:0;right:0;bottom:96px;overflow:hidden;background:#ffd400;color:#0d1117;font-weight:900;font-size:.8rem;white-space:nowrap;border-top:3px solid #c8102e}
.track{display:inline-flex;padding:6px 0;animation:tick 30s linear infinite}
@keyframes tick{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.track{animation:none}}
</style>
