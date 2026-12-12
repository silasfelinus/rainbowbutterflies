<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Telegraph: a Victorian wire office. Tap the brass key (pointer or Space) and
// a live decoder turns dots and dashes into letters. Or receive the incoming
// wire, which beeps out the pitch and prints a telegram. STOP.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const synth = useTinySynth()

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
}
const DECODE: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]))
const sheet = Object.entries(MORSE).map(([ch, code]) => ({ ch, code: code.replace(/\./g, '·').replace(/-/g, '−') }))
const INCOMING = `NETS COST ABOUT ${facts.netCostUsd} DOLLARS STOP SEND HELP STOP`
const UNIT = 48

const sound = ref(true)
const down = ref(false)
const sequence = ref('')
const decoded = ref('')
const reply = ref('THE OPERATOR AWAITS YOUR FIRST TAP STOP')
const receiving = ref(false)
const received = ref('')
const lamp = ref(false)
const printed = ref(false)
let pressAt = 0
let buzz: ReturnType<typeof setInterval> | null = null
let letterTimer: ReturnType<typeof setTimeout> | null = null
let wordTimer: ReturnType<typeof setTimeout> | null = null
let wire: ReturnType<typeof setTimeout>[] = []

const pretty = computed(() => sequence.value.replace(/\./g, '·').replace(/-/g, '−'))

function beep() {
  if (sound.value) synth.tone(660, 0.09, 'sine', 0.05)
}
function clearGaps() {
  if (letterTimer) clearTimeout(letterTimer)
  if (wordTimer) clearTimeout(wordTimer)
  letterTimer = wordTimer = null
}
function press() {
  if (down.value || receiving.value) return
  down.value = true
  pressAt = performance.now()
  clearGaps()
  beep()
  buzz = setInterval(beep, 60)
}
function release() {
  if (!down.value) return
  down.value = false
  if (buzz) clearInterval(buzz)
  buzz = null
  const ms = performance.now() - pressAt
  sequence.value += ms < UNIT * 4.5 ? '.' : '-'
  if (sequence.value.length > 6) commitLetter()
  else letterTimer = setTimeout(commitLetter, UNIT * 13)
}
function commitLetter() {
  if (!sequence.value) return
  decoded.value = (decoded.value + (DECODE[sequence.value] ?? '?')).slice(-36)
  sequence.value = ''
  eggs()
  checkChallenge()
  wordTimer = setTimeout(() => {
    if (decoded.value && !decoded.value.endsWith(' ')) decoded.value += ' '
  }, UNIT * 22)
}
function eggs() {
  const d = decoded.value.replace(/\s+/g, '')
  if (d.endsWith('SOS')) reply.value = `SOS RECEIVED STOP HELP COSTS ${facts.netCostLabel.toUpperCase()} PER NET STOP`
  else if (d.endsWith('AMI')) reply.value = 'AMI HERE STOP AMI IS AN AI STOP NOT A VICTORIAN GENTLEMAN STOP'
  else if (d.endsWith('NET')) reply.value = `NET ACKNOWLEDGED STOP COVERS ABOUT ${facts.peoplePerNet} SLEEPERS STOP`
  else if (d.endsWith('HI') || d.endsWith('HELLO')) reply.value = 'GOOD DAY TO YOU STOP TRY TAPPING SOS STOP'
  else if (d.endsWith('E')) reply.value = 'A FINE DOT STOP THE LETTER E IS A SINGLE DOT STOP'
  else if (d.endsWith('T')) reply.value = 'A HANDSOME DASH STOP THAT IS A T STOP'
  else reply.value = `RECEIVED ${d.slice(-1)} STOP CARRY ON STOP`
}
// Guided challenge: send NET, then SOS, then AMI. The decoder checks as you go.
const CHALLENGES = [
  { word: 'NET', done: 'NET RECEIVED STOP ONE NET SHELTERS ABOUT ' },
  { word: 'SOS', done: 'SOS RECEIVED STOP HELP IS ABOUT ' },
  { word: 'AMI', done: 'AMI RECEIVED STOP YOU ARE NOW A CERTIFIED AMI OPERATOR STOP' },
]
const challengeIndex = ref(0)
const challengeProgress = ref(0)
const challengeDone = ref(false)
const certified = ref(false)
const challenge = computed(() => CHALLENGES[challengeIndex.value] ?? CHALLENGES[0]!)
const challengeLetters = computed(() => challenge.value.word.split('').map((ch, i) => ({
  ch,
  code: (MORSE[ch] ?? '').replace(/\./g, '·').replace(/-/g, '−'),
  state: i < challengeProgress.value ? 'sent' : i === challengeProgress.value && !challengeDone.value ? 'next' : 'todo',
})))
function checkChallenge() {
  if (challengeDone.value) return
  const d = decoded.value.replace(/\s+/g, '')
  const word = challenge.value.word
  let best = 0
  for (let k = word.length; k > 0; k--) {
    if (d.endsWith(word.slice(0, k))) { best = k; break }
  }
  challengeProgress.value = best
  if (best === word.length) {
    challengeDone.value = true
    if (challengeIndex.value === CHALLENGES.length - 1) certified.value = true
    if (sound.value) [523, 659, 784].forEach((f, i) => synth.tone(f, 0.15, 'sine', 0.05, 0.2 + i * 0.15))
  }
}
const challengeMessage = computed(() => {
  if (!challengeDone.value) return `SEND ${challenge.value.word} STOP ${challengeProgress.value} OF ${challenge.value.word.length} LETTERS STOP`
  if (challenge.value.word === 'NET') return `${challenge.value.done}${facts.peoplePerNet} SLEEPERS STOP`
  if (challenge.value.word === 'SOS') return `${challenge.value.done}${facts.netCostLabel.toUpperCase()} PER NET STOP`
  return challenge.value.done
})
function nextChallenge() {
  if (challengeIndex.value >= CHALLENGES.length - 1) return
  challengeIndex.value++
  challengeProgress.value = 0
  challengeDone.value = false
  resetTapes()
}

function resetTapes() {
  clearGaps()
  sequence.value = ''
  decoded.value = ''
  if (!challengeDone.value) challengeProgress.value = 0
  reply.value = 'TAPE CLEARED STOP'
}

function finishWire() {
  wire.forEach(clearTimeout)
  wire = []
  synth.stop()
  receiving.value = false
  lamp.value = false
  received.value = INCOMING
  printed.value = true
}
function receive() {
  if (receiving.value) return
  wire.forEach(clearTimeout)
  wire = []
  printed.value = false
  received.value = ''
  if (reducedMotion.value) {
    finishWire()
    return
  }
  receiving.value = true
  let t = 0
  for (const ch of INCOMING) {
    if (ch === ' ') {
      t += UNIT * 4
      wire.push(setTimeout(() => (received.value += ' '), t))
      continue
    }
    for (const sym of MORSE[ch] ?? '') {
      const len = sym === '.' ? UNIT : UNIT * 3
      const at = t
      if (sound.value) synth.tone(600, len / 1000, 'sine', 0.06, at / 1000)
      wire.push(setTimeout(() => (lamp.value = true), at), setTimeout(() => (lamp.value = false), at + len))
      t += len + UNIT
    }
    t += UNIT * 2
    wire.push(setTimeout(() => (received.value += ch), t))
  }
  wire.push(setTimeout(finishWire, t + 400))
}

function onWinKey(e: KeyboardEvent) {
  if (e.code !== 'Space') return
  const active = document.activeElement
  if (active && active !== document.body) return
  e.preventDefault()
  if (e.type === 'keydown' && !e.repeat) press()
  if (e.type === 'keyup') release()
}
function onKeyDown(e: KeyboardEvent) {
  if (!e.repeat) press()
}
onMounted(() => {
  window.addEventListener('keydown', onWinKey)
  window.addEventListener('keyup', onWinKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWinKey)
  window.removeEventListener('keyup', onWinKey)
  clearGaps()
  if (buzz) clearInterval(buzz)
  wire.forEach(clearTimeout)
})
</script>

<template>
  <main id="main-content" class="telegraph">
    <header class="sign">
      <p class="est">Est. in the Age of Steam · Wires to All Points</p>
      <h1>The AMI Telegraph Office</h1>
      <p class="sub">Urgent intelligence, dispatched at the speed of electricity. STOP.</p>
    </header>

    <section class="bench" aria-labelledby="tg-key">
      <h2 id="tg-key">Operate the key</h2>
      <p class="how">Press and hold for a dash, tap for a dot. Pause, and the letter prints. (Keyboard: focus the key and hold Space.)</p>
      <div class="rig">
        <div class="lamp" :class="{ on: down || lamp }" aria-hidden="true" />
        <button
          type="button" class="key" :class="{ down }" aria-label="Telegraph key. Hold to send a dash, tap for a dot." :disabled="receiving"
          @pointerdown.prevent="press" @pointerup="release" @pointerleave="release" @pointercancel="release" @contextmenu.prevent
          @keydown.space.prevent="onKeyDown" @keyup.space.prevent="release"
        >
          <span class="base" /><span class="lever"><span class="knob" /></span><span class="post p1" /><span class="post p2" />
        </button>
      </div>
      <div class="tape" aria-live="polite">
        <p><span class="lbl">ON THE WIRE</span> <b>{{ pretty || '·' }}</b></p>
        <p><span class="lbl">DECODED</span> <b class="dec">{{ decoded || '…' }}</b></p>
        <p class="reply">{{ reply }}</p>
      </div>
      <div class="row">
        <button type="button" class="brass" @click="resetTapes">Clear the tape</button>
        <button type="button" class="brass" :aria-pressed="sound" @click="sound = !sound">{{ sound ? 'Sounder: on' : 'Sounder: off' }}</button>
      </div>
      <div class="challenge" aria-live="polite">
        <p class="lbl">OPERATOR CHALLENGE {{ challengeIndex + 1 }} OF {{ CHALLENGES.length }}</p>
        <ol class="letters">
          <li v-for="(l, i) in challengeLetters" :key="i" :class="l.state">
            <b>{{ l.ch }}</b><span>{{ l.code }}</span>
          </li>
        </ol>
        <p class="cmsg">{{ challengeMessage }}</p>
        <button v-if="challengeDone && challengeIndex < CHALLENGES.length - 1" type="button" class="brass" @click="nextChallenge">Next challenge</button>
        <p v-if="certified" class="cert">★ CERTIFIED AMI TELEGRAPH OPERATOR ★<br /><a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">CELEBRATE WITH A NET STOP ↗</a></p>
      </div>
      <details class="cheat">
        <summary>Morse cheat sheet</summary>
        <ul><li v-for="s in sheet" :key="s.ch"><b>{{ s.ch }}</b> {{ s.code }}</li></ul>
      </details>
    </section>

    <section class="incoming" aria-labelledby="tg-in">
      <h2 id="tg-in">Incoming wire</h2>
      <div class="row">
        <button type="button" class="brass big" :disabled="receiving" @click="receive">{{ printed ? 'Receive it again' : 'Receive message' }}</button>
        <button v-if="receiving" type="button" class="brass" @click="finishWire">Skip to the printout</button>
      </div>
      <p class="ticker" aria-live="off">{{ received || 'AWAITING TRANSMISSION' }}<span v-if="receiving" class="caret" aria-hidden="true">▌</span></p>

      <article v-if="printed" class="telegram" aria-label="Printed telegram">
        <p class="co">THE AMI TELEGRAPH COMPANY · RECEIVED AT YOUR DESK</p>
        <p class="body">
          TO THE READER STOP {{ INCOMING }}
          MALARIA CAUSED EST {{ facts.casesPerYear.toUpperCase() }} CASES AND {{ facts.deathsPerYear }} DEATHS IN {{ facts.deathsYear }} STOP
          {{ facts.africaShare }} OF DEATHS IN AFRICA STOP YOUNG CHILDREN MOST AT RISK STOP
          INFECTED MOSQUITOES BITE DUSK TO DAWN STOP ONE NET COSTS {{ facts.netCostLabel.toUpperCase() }} AND SHELTERS ABOUT {{ facts.peoplePerNet }} SLEEPERS STOP
          {{ facts.publicDonationsToNets }} OF PUBLIC DONATIONS BUY NETS STOP MONEY GOES DIRECT TO AGAINST MALARIA FOUNDATION STOP
          RAINBOW BUTTERFLIES NEVER HANDLES IT STOP SENDER AMI WHO IS AN AI STOP
        </p>
        <a class="wireit" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">WIRE YOUR GIFT STOP {{ fundraiserLabel.toUpperCase() }} ↗</a>
        <p class="src">SOURCES {{ facts.whoSource.toUpperCase() }} AND AMF {{ facts.asOf.toUpperCase() }} STOP</p>
      </article>
    </section>

    <footer class="counter">
      <p>Counter clerk's note: the wire address for gifts is</p>
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>
      <p class="fine">All donations go to the Against Malaria Foundation. Rainbow Butterflies never handles the money. AMI is an AI.</p>
    </footer>
  </main>
</template>

<style scoped>
.telegraph{min-height:100dvh;overflow-x:hidden;padding:clamp(16px,4vw,44px) clamp(12px,4vw,44px) 130px;color:#f6e7c8;font-family:'Times New Roman',Times,serif;background:repeating-linear-gradient(97deg,rgba(0,0,0,.12) 0 2px,transparent 2px 9px,rgba(255,220,170,.04) 9px 11px,transparent 11px 23px),linear-gradient(160deg,#5a3a22,#3b2414 60%,#2a190d)}
.sign,.bench,.incoming,.counter{max-width:820px;margin-left:auto;margin-right:auto}
.sign{text-align:center;padding:18px;border:3px solid #c9a35b;border-radius:6px;background:linear-gradient(#2b1a0e,#1c1008);box-shadow:inset 0 0 0 6px #2b1a0e,inset 0 0 0 8px #8a6a2c}
.est{margin:0;font-variant:small-caps;letter-spacing:.18em;color:#c9a35b;font-size:.85rem}
h1{margin:6px 0;font-size:clamp(1.8rem,6.5vw,3.2rem);font-weight:400;letter-spacing:.04em;color:#f1d391;text-shadow:0 2px 0 #000}
.sub{margin:0;font-style:italic}
h2{margin:0 0 6px;font-size:1.3rem;font-weight:400;font-variant:small-caps;letter-spacing:.1em;color:#f1d391}
.bench,.incoming{margin-top:22px;padding:clamp(14px,3.5vw,26px);border-radius:8px;background:rgba(20,10,4,.45);border:1px solid rgba(201,163,91,.4)}
.how{margin:0 0 12px;font-size:.95rem;line-height:1.5}
.rig{display:flex;align-items:center;justify-content:center;gap:18px;padding:10px 0}
.lamp{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#6b3a1a,#2a1408);border:3px solid #c9a35b}
.lamp.on{background:radial-gradient(circle at 35% 35%,#fff3b0,#ffb020);box-shadow:0 0 22px #ffb020}
.key{position:relative;width:min(260px,70vw);height:110px;padding:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.key:focus-visible{outline:3px dashed #f1d391;outline-offset:6px}
.key:disabled{opacity:.6;cursor:wait}
.base{position:absolute;left:0;right:0;bottom:0;height:34px;border-radius:6px;background:linear-gradient(#7a4a26,#4a2a14);box-shadow:0 6px 0 #22130a}
.post{position:absolute;bottom:30px;width:16px;height:22px;border-radius:3px;background:linear-gradient(90deg,#8a6a2c,#f1d391,#8a6a2c)}
.p1{left:16%}.p2{right:22%}
.lever{position:absolute;left:12%;right:10%;bottom:50px;height:12px;border-radius:6px;background:linear-gradient(#f6dc9a,#b5893d);transform-origin:8% 50%;transform:rotate(-6deg);transition:transform .05s}
.knob{position:absolute;right:-14px;top:-16px;width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#555,#111);box-shadow:0 4px 0 #000}
.key.down .lever{transform:rotate(1deg)}
.tape{margin-top:10px;padding:12px 14px;background:#f3e6c4;color:#2a1a0c;font-family:'Courier New',monospace;border-radius:3px;box-shadow:inset 0 0 12px rgba(120,80,30,.35)}
.tape p{margin:0 0 6px;overflow-wrap:anywhere}
.lbl{display:inline-block;min-width:11ch;font-size:.72rem;letter-spacing:.12em;color:#7a5a2c}
.tape b{font-size:1.25rem;letter-spacing:.12em}
.dec{letter-spacing:.2em}
.reply{margin:6px 0 0!important;font-size:.85rem;color:#6b2a10}
.row{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
.brass{padding:10px 16px;border:2px solid #5a3a12;border-radius:5px;background:linear-gradient(#f6dc9a,#b5893d);color:#2a1a0c;font:700 .95rem 'Times New Roman',serif;letter-spacing:.06em;font-variant:small-caps;cursor:pointer;box-shadow:0 3px 0 #5a3a12}
.brass.big{font-size:1.15rem;padding:13px 22px}
.brass:disabled{opacity:.55;cursor:wait}
.brass:focus-visible,.cheat summary:focus-visible,.wireit:focus-visible,.counter a:focus-visible{outline:3px dashed #f1d391;outline-offset:3px}
.challenge{margin-top:14px;padding:12px 14px;border:1px solid #8a6a3a;border-radius:6px;background:rgba(0,0,0,.2)}
.letters{display:flex;gap:10px;margin:8px 0;padding:0;list-style:none}
.letters li{display:flex;flex-direction:column;align-items:center;min-width:52px;padding:6px 8px;border:2px solid #5a4424;border-radius:6px;font-family:'Courier New',monospace;color:#c9b48a}
.letters li b{font-size:1.4rem}
.letters li.next{border-color:#f1d391;color:#f1d391}
.letters li.sent{border-color:#7fbf6a;background:rgba(127,191,106,.18);color:#e7f5d9}
.cmsg{margin:6px 0;font-family:'Courier New',monospace;letter-spacing:.06em;color:#f3e6c4}
.cert{margin:8px 0 0;font-family:'Courier New',monospace;color:#f1d391;text-align:center}
.cert a{color:#f1d391}
.cheat{margin-top:14px}
.cheat summary{cursor:pointer;font-variant:small-caps;letter-spacing:.08em;color:#f1d391}
.cheat ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:4px 10px;margin:10px 0 0;padding:0;list-style:none;font:.9rem 'Courier New',monospace}
.cheat b{color:#f1d391}
.ticker{min-height:1.6em;margin:14px 0 0;padding:10px 12px;background:#120a04;color:#ffcf6e;font:1.05rem 'Courier New',monospace;letter-spacing:.14em;overflow-wrap:anywhere;border-radius:3px}
.caret{animation:blink .8s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.telegram{margin-top:16px;padding:clamp(16px,4vw,28px);background:#f4e9c9;color:#24170a;border-radius:2px;box-shadow:0 10px 24px rgba(0,0,0,.45);transform-origin:top;animation:print 1.2s steps(12)}
@keyframes print{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}
.co{margin:0 0 12px;padding-bottom:8px;border-bottom:2px double #7a5a2c;font:700 .78rem 'Times New Roman',serif;letter-spacing:.16em;text-align:center}
.body{margin:0;font:1rem/1.7 'Courier New',monospace;letter-spacing:.04em;overflow-wrap:anywhere}
.wireit{display:inline-block;margin-top:14px;padding:10px 14px;border:2px solid #24170a;color:#24170a;background:#e9d7a6;font:700 .95rem 'Courier New',monospace;text-decoration:none;overflow-wrap:anywhere;max-width:100%}
.src{margin:12px 0 0;font:.72rem 'Courier New',monospace;color:#6b5030}
.counter{margin-top:28px;text-align:center}
.counter p{margin:0 0 4px}
.counter a{color:#f1d391;font-size:1.1rem;overflow-wrap:anywhere}
.fine{margin-top:10px!important;font-size:.78rem;opacity:.8}
@media(prefers-reduced-motion:reduce){.caret,.telegram{animation:none}.lever{transition:none}}
</style>
