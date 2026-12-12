<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

// Cyberpunk: you are a netrunner breaching MOSQUITO CORP (fictional) to
// deploy bed nets. Timing hack: hit HACK while the cursor is in the zone.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

const SHARDS = [
  `SHARD_01 // one long-lasting insecticidal net = ${facts.netCostLabel}. cheapest firewall in the sprawl.`,
  `SHARD_02 // ${facts.publicDonationsToNets} of public donations to the Against Malaria Foundation buy nets. zero skim.`,
  `SHARD_03 // ${facts.deathsPerYear} malaria deaths in ${facts.deathsYear}, ${facts.africaShare} in Africa. vector: Anopheles mosquitoes, active dusk to dawn.`,
]
const GLYPHS = '01#$%&@!?<>/\\|=+*ABCDEF'

const breaches = ref(0)
const cursor = ref(0)
const zoneStart = ref(40)
const zoneWidth = ref(22)
const misses = ref(0)
const alarm = ref(false)
const traced = ref(false)
const lostShards = ref(0)
const traceLevel = computed(() => (traced.value ? 100 : Math.min(99, misses.value * 33)))
const status = ref('> standing by. press HACK (or Space) when the cursor is inside the zone.')
const revealed = ref<string[]>(['', '', ''])
const unlocked = computed(() => breaches.value >= 3)

let raf = 0
let last = 0
let dir = 1
let scramble: ReturnType<typeof setInterval> | null = null
const timers: ReturnType<typeof setTimeout>[] = []

function speed() {
  return 42 + breaches.value * 24
}
function newZone() {
  zoneWidth.value = Math.max(12, 22 - breaches.value * 4)
  zoneStart.value = 5 + Math.random() * (90 - zoneWidth.value)
}
function frame(now: number) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  let next = cursor.value + dir * speed() * dt
  if (next >= 100) { next = 100; dir = -1 }
  if (next <= 0) { next = 0; dir = 1 }
  cursor.value = next
  raf = requestAnimationFrame(frame)
}
function startLoop() {
  if (reducedMotion.value || unlocked.value || traced.value || raf) return
  last = 0
  raf = requestAnimationFrame(frame)
}
function stopLoop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}
// Reduced motion: turn-based, the cursor steps instead of sweeping.
function step() {
  cursor.value = (cursor.value + 7) % 101
  tone(660, 0.03, 'square', 0.02)
}

function decrypt(index: number) {
  const target = SHARDS[index] ?? ''
  if (reducedMotion.value) {
    revealed.value[index] = target
    return
  }
  let tick = 0
  if (scramble) clearInterval(scramble)
  scramble = setInterval(() => {
    tick++
    const done = Math.floor((tick / 18) * target.length)
    revealed.value[index] = target.slice(0, done) + Array.from({ length: Math.max(0, target.length - done) }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? '#').join('').slice(0, 24)
    if (tick >= 18) {
      revealed.value[index] = target
      if (scramble) clearInterval(scramble)
      scramble = null
    }
  }, 45)
}

function hack() {
  if (unlocked.value || traced.value) return
  const inside = cursor.value >= zoneStart.value && cursor.value <= zoneStart.value + zoneWidth.value
  if (inside) {
    const index = breaches.value
    breaches.value++
    tone(880, 0.08, 'square', 0.05)
    tone(1320, 0.12, 'square', 0.05, 0.08)
    decrypt(index)
    if (unlocked.value) {
      stopLoop()
      status.value = '> ACCESS GRANTED. night-bite protocol overridden. uplink open: UPLOAD CREDITS.'
      ;[523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.04, 0.25 + i * 0.1))
    } else {
      status.value = `> breach ${breaches.value}/3 confirmed. ICE is adapting. speed up, runner.`
      newZone()
    }
  } else {
    misses.value++
    if (misses.value >= 3) {
      flatline()
      return
    }
    status.value = `> ICE DETECTED. trace at ${traceLevel.value}%. one more slip and they find you.`
    tone(110, 0.35, 'sawtooth', 0.07)
    if (!reducedMotion.value) {
      alarm.value = true
      timers.push(setTimeout(() => (alarm.value = false), 520))
    }
  }
}
// Real failure state: three misses and Mosquito Corp traces you. The deck
// locks, the shards re-encrypt, and you jack back in from zero. Nobody is
// hurt; the runner just sulks briefly and tries again.
function flatline() {
  traced.value = true
  lostShards.value = breaches.value
  stopLoop()
  if (scramble) clearInterval(scramble)
  scramble = null
  breaches.value = 0
  revealed.value = ['', '', '']
  status.value = '> TRACE COMPLETE. connection severed. Mosquito Corp re-encrypted everything.'
  ;[220, 165, 110, 82].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.06, i * 0.18))
  if (!reducedMotion.value) {
    alarm.value = true
    timers.push(setTimeout(() => (alarm.value = false), 900))
  }
}
function jackIn() {
  traced.value = false
  misses.value = 0
  status.value = '> new identity loaded. trace cleared. the ICE remembers you, but so do the sleepers.'
  newZone()
  startLoop()
  tone(440, 0.06, 'square', 0.04)
  tone(660, 0.08, 'square', 0.04, 0.07)
}
function reboot() {
  traced.value = false
  breaches.value = 0
  misses.value = 0
  revealed.value = ['', '', '']
  status.value = '> rebooted deck. MOSQUITO CORP patched its ICE. go again.'
  newZone()
  startLoop()
}
function onKey(event: KeyboardEvent) {
  if (event.code !== 'Space' && event.key !== ' ') return
  const target = event.target as HTMLElement | null
  if (target && target.closest('button, a, input, textarea, select, [contenteditable]')) return
  event.preventDefault()
  hack()
}

const rain = Array.from({ length: 26 }, (_, i) => ({ left: `${(i * 39) % 100}%`, delay: `${((i * 7) % 13) / 10}s`, dur: `${0.7 + ((i * 3) % 5) / 10}s`, h: `${40 + ((i * 11) % 60)}px` }))

watch(reducedMotion, calm => (calm ? stopLoop() : startLoop()))

onMounted(() => {
  newZone()
  window.addEventListener('keydown', onKey)
  startLoop()
})
onBeforeUnmount(() => {
  stopLoop()
  if (scramble) clearInterval(scramble)
  timers.forEach(clearTimeout)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <main id="main-content" class="cyberpunk" :class="{ alarm }">
    <div class="sky" aria-hidden="true">
      <div class="city" /><div class="city far" />
      <i v-for="(r, i) in rain" :key="i" class="drop" :style="{ left: r.left, animationDelay: r.delay, animationDuration: r.dur, height: r.h }" />
    </div>
    <div class="scan" aria-hidden="true" />

    <header class="hud head">
      <p class="tagline">NEON SPRAWL · 23:59 · RAIN 100% · NETRUNNER: YOU</p>
      <h1 class="glitch" data-text="BREACH MOSQUITO CORP">BREACH MOSQUITO CORP</h1>
      <p class="brief">Mosquito Corp (fictional, extremely evil) runs the night shift: from dusk to dawn its Anopheles drones bite sleepers and spread the malaria parasite. Young kids are its softest targets. Your job: jack in, crack three layers of ICE, and push bed nets onto the grid.</p>
    </header>

    <section class="hud deck" aria-labelledby="cp-deck">
      <h2 id="cp-deck">// INTRUSION DECK <span>BREACH {{ breaches }}/3</span></h2>
      <div class="bar" role="img" :aria-label="`Cursor at ${Math.round(cursor)} percent, target zone from ${Math.round(zoneStart)} to ${Math.round(zoneStart + zoneWidth)} percent`">
        <div class="zone" :style="{ left: `${zoneStart}%`, width: `${zoneWidth}%` }" />
        <div class="cur" :style="{ left: `${cursor}%` }" />
      </div>
      <div class="keys">
        <button type="button" class="hack" :disabled="unlocked || traced" @click="hack">HACK <kbd>Space</kbd></button>
        <button v-if="reducedMotion && !unlocked && !traced" type="button" class="ghost" @click="step">STEP CURSOR ›</button>
        <button v-if="unlocked" type="button" class="ghost" @click="reboot">REBOOT DECK</button>
      </div>
      <div class="trace" role="img" :aria-label="`Trace ${traceLevel} percent`">
        <span>TRACE</span><i v-for="n in 3" :key="n" :class="{ hot: misses >= n || traced }" /><b>{{ traceLevel }}%</b>
      </div>
      <p class="status" aria-live="polite">{{ status }}</p>
      <div v-if="traced" class="flatline" role="alert">
        <p class="fl-head">// TRACED</p>
        <p>Mosquito Corp found your deck and kicked you off the grid.<span v-if="lostShards"> You lose {{ lostShards }} decrypted {{ lostShards === 1 ? 'shard' : 'shards' }}.</span> Out here, failing is just the price of the next try.</p>
        <p class="fl-fact">While you reroute: outside this game, a net doesn't need you to win anything. It costs {{ facts.netCostLabel }} and just works, every night.</p>
        <button type="button" class="hack small" @click="jackIn">JACK BACK IN</button>
      </div>
      <p v-if="reducedMotion" class="note">Low-motion mode: the cursor moves only when you press STEP.</p>
    </section>

    <section class="hud shards" aria-labelledby="cp-shards">
      <h2 id="cp-shards">// DATA SHARDS</h2>
      <ol>
        <li v-for="(s, i) in revealed" :key="i" :class="{ open: s }">
          <span class="lock">{{ s ? '◆' : '◇' }}</span>{{ s || `ENCRYPTED ${'▓'.repeat(14)}` }}
        </li>
      </ol>
    </section>

    <section class="hud uplink" :class="{ live: unlocked }">
      <h2>// UPLINK</h2>
      <a v-if="unlocked" class="upload" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">▲ UPLOAD CREDITS ▲</a>
      <p v-else class="locked">UPLOAD CREDITS: LOCKED. Breach 3 layers to open the big uplink.</p>
      <p class="url">direct line, no ICE: <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a></p>
      <p class="fine">Credits route straight to the Against Malaria Foundation, a real charity that buys real nets. Rainbow Butterflies never touches a single cred. The fundraiser is named after AMI, which is an AI (a friendly one, not corporate ICE). {{ facts.fundraiserNets }} nets uploaded so far. Mosquito Corp is not a real company. Data: {{ facts.whoSource }}; AMF.</p>
    </section>
  </main>
</template>

<style scoped>
.cyberpunk{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(14px,4vw,36px) clamp(12px,4vw,36px) 130px;color:#c9f9ff;font-family:'Courier New','Lucida Console',monospace;background:radial-gradient(ellipse at 50% 120%,#ff2bd666,transparent 60%),linear-gradient(#05010f,#140530 55%,#2a0848)}
.sky{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.city{position:absolute;left:0;right:0;bottom:0;height:42%;background:repeating-linear-gradient(90deg,#0a0420 0 30px,#120632 30px 54px,#080318 54px 90px);clip-path:polygon(0 40%,8% 40%,8% 10%,16% 10%,16% 55%,24% 55%,24% 0,31% 0,31% 35%,40% 35%,40% 20%,47% 20%,47% 60%,56% 60%,56% 8%,64% 8%,64% 45%,72% 45%,72% 25%,80% 25%,80% 50%,88% 50%,88% 15%,95% 15%,95% 38%,100% 38%,100% 100%,0 100%);opacity:.95}
.city::after{content:'';position:absolute;inset:0;background:radial-gradient(#ff2bd6 1px,transparent 1.5px) 0 0/14px 18px,radial-gradient(#00f0ff 1px,transparent 1.5px) 7px 9px/14px 18px;opacity:.5}
.city.far{height:55%;opacity:.35;transform:scaleX(-1)}
.drop{position:absolute;top:-80px;width:1px;background:linear-gradient(transparent,#00f0ffaa);animation:rain 1s linear infinite}
.scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,#0000004d 2px 4px);z-index:5}
.hud{position:relative;z-index:2;max-width:760px;margin:0 auto 18px;padding:16px;border:1px solid #00f0ff66;background:#07021acc;box-shadow:0 0 18px #00f0ff22,inset 0 0 24px #ff2bd611}
.hud::before,.hud::after{content:'';position:absolute;width:18px;height:18px;border:2px solid #ff2bd6}
.hud::before{top:-2px;left:-2px;border-right:0;border-bottom:0}.hud::after{bottom:-2px;right:-2px;border-left:0;border-top:0}
.tagline{margin:0;font-size:.68rem;letter-spacing:.14em;color:#ff2bd6}
.glitch{position:relative;margin:8px 0;font-family:Impact,'Arial Black',sans-serif;font-size:clamp(2rem,9vw,3.8rem);line-height:.95;letter-spacing:.03em;color:#fff;text-shadow:0 0 12px #00f0ff}
.glitch::before,.glitch::after{content:attr(data-text);position:absolute;inset:0;overflow:hidden}
.glitch::before{color:#ff2bd6;transform:translate(-2px,0);clip-path:inset(0 0 60% 0);animation:glitch 2.4s steps(1) infinite}
.glitch::after{color:#00f0ff;transform:translate(2px,0);clip-path:inset(55% 0 0 0);animation:glitch 1.9s steps(1) infinite reverse}
.brief{margin:0;line-height:1.55;font-size:.92rem}
h2{margin:0 0 12px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:.95rem;letter-spacing:.12em;color:#00f0ff}
h2 span{color:#ff2bd6}
.bar{position:relative;height:44px;border:2px solid #00f0ff;background:repeating-linear-gradient(90deg,#00f0ff14 0 1px,transparent 1px 10%),#020010;overflow:hidden}
.zone{position:absolute;top:0;bottom:0;background:#ff2bd655;border-inline:2px solid #ff2bd6;box-shadow:0 0 16px #ff2bd6}
.cur{position:absolute;top:-4px;bottom:-4px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 10px #00f0ff,0 0 20px #00f0ff}
.keys{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.hack{padding:14px 28px;border:2px solid #ff2bd6;background:#ff2bd622;color:#fff;font:inherit;font-weight:900;font-size:1.25rem;letter-spacing:.2em;cursor:pointer;text-shadow:0 0 8px #ff2bd6;box-shadow:0 0 16px #ff2bd666;clip-path:polygon(0 0,92% 0,100% 30%,100% 100%,8% 100%,0 70%)}
.hack:disabled{opacity:.4;cursor:default}
.hack kbd{font-size:.6em;letter-spacing:0;opacity:.7}
.ghost{padding:10px 16px;border:1px solid #00f0ff;background:transparent;color:#00f0ff;font:inherit;cursor:pointer}
button:focus-visible,a:focus-visible{outline:2px solid #fff;outline-offset:3px;box-shadow:0 0 0 5px #ff2bd6}
.trace{display:flex;align-items:center;gap:6px;margin-top:12px;font-size:.75rem;letter-spacing:.14em;color:#8d9bc0}
.trace i{width:34px;height:10px;border:1px solid #ff003c88;background:#1a0010}
.trace i.hot{background:#ff003c;box-shadow:0 0 10px #ff003c}
.trace b{color:#ff6b8b;font-weight:900}
.flatline{margin-top:12px;padding:14px;border:2px solid #ff003c;background:#2a0010cc;color:#ffd6de;font-size:.88rem;line-height:1.5;box-shadow:0 0 24px #ff003c55}
.flatline p{margin:0 0 8px}
.fl-head{color:#ff3d6b;font-weight:900;letter-spacing:.2em}
.fl-fact{color:#7dffb0}
.hack.small{padding:10px 20px;font-size:1rem}
.status{min-height:2.6em;margin:12px 0 0;color:#7dffb0;font-size:.85rem}
.note{margin:4px 0 0;font-size:.72rem;opacity:.7}
.shards ol{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.shards li{padding:10px;border:1px dashed #00f0ff44;color:#5c6b8a;font-size:.85rem;line-height:1.45;word-break:break-word}
.shards li.open{color:#fff;border-style:solid;border-color:#00f0ff;text-shadow:0 0 6px #00f0ff;animation:flick .4s steps(3)}
.lock{margin-right:8px;color:#ff2bd6}
.uplink{text-align:center}
.uplink.live{border-color:#ff2bd6;box-shadow:0 0 40px #ff2bd666}
.upload{display:inline-block;padding:16px 26px;border:2px solid #00f0ff;background:linear-gradient(90deg,#ff2bd6,#7b2bff,#00f0ff);color:#fff;font-family:Impact,sans-serif;font-size:clamp(1.4rem,6vw,2.2rem);letter-spacing:.1em;text-decoration:none;text-shadow:0 0 8px #000;animation:pulse 1.2s ease-in-out infinite}
.locked{margin:0;color:#ff2bd6;font-size:.85rem}
.url{margin:14px 0 0;font-size:.85rem;word-break:break-all}
.url a{color:#00f0ff;font-weight:900}
.fine{margin:12px 0 0;font-size:.7rem;line-height:1.5;color:#8d9bc0}
.alarm .hud{animation:shake .5s}
.alarm::after{content:'';position:absolute;inset:0;z-index:6;pointer-events:none;background:#ff003c33;animation:flick .5s steps(4)}
@keyframes rain{to{transform:translateY(110vh)}}
@keyframes glitch{0%,100%{transform:translate(0)}20%{transform:translate(-3px,1px)}40%{transform:translate(3px,-1px)}60%{transform:translate(-1px,2px)}80%{transform:translate(2px,0)}}
@keyframes shake{0%,100%{transform:translate(0)}20%{transform:translate(-8px,2px)}40%{transform:translate(7px,-3px)}60%{transform:translate(-5px,3px)}80%{transform:translate(4px,-1px)}}
@keyframes flick{0%{opacity:.2}50%{opacity:1}75%{opacity:.4}100%{opacity:1}}
@keyframes pulse{50%{box-shadow:0 0 30px #00f0ff}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
