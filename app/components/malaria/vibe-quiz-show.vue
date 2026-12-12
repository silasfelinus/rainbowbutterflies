<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Quiz show: THE NET WORTH QUIZ. Five questions built only from the facts,
// two lifelines, a points ladder worth nothing, and a grand prize that is
// the donation link.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

type Question = { q: string; options: string[]; answer: number; hint: string; win: string; lose: string }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const QUESTIONS: Question[] = [
  { q: 'Through the Against Malaria Foundation, what does one long-lasting insecticidal net cost, on average?', options: ['About US$20', cap(facts.netCostLabel), 'About US$200', 'One firm handshake'], answer: 1, hint: 'My calculations say: less than a sandwich. Considerably less.', win: 'Correct! Cheaper than the parking at this studio!', lose: `Ooh, no! It is ${facts.netCostLabel}. Bargain of the century.` },
  { q: 'What share of public donations to the Against Malaria Foundation goes to buying nets?', options: ['10%', '50%', 'Whatever is left after the snacks', facts.publicDonationsToNets], answer: 3, hint: 'All of it. Every single bit. I am an AI and even I find that remarkable.', win: 'YES! Every public dollar becomes nets!', lose: `It is ${facts.publicDonationsToNets}! Every public dollar becomes nets!` },
  { q: `According to the WHO, about how many people died of malaria in ${facts.deathsYear}?`, options: [facts.deathsPerYear, '6,100', '61,000', '6.1 million'], answer: 0, hint: 'My database says: hundreds of thousands.', win: 'Correct. And that is exactly why we are here tonight.', lose: `The answer is ${facts.deathsPerYear}. That is exactly why we are here tonight.` },
  { q: 'What share of malaria deaths happen in Africa?', options: ['5%', '25%', facts.africaShare, '50%'], answer: 2, hint: 'Nearly all of them.', win: `Right: ${facts.africaShare}. That is where the nets go!`, lose: `It is ${facts.africaShare}. Nearly all of them.` },
  { q: 'When do the mosquitoes that spread malaria mostly bite?', options: ['At lunchtime', 'Between dusk and dawn', 'Only on Mondays', 'During quiz shows'], answer: 1, hint: 'Think: bedtime. Which is why a net over the bed works so well.', win: 'Dusk to dawn! Which is why nets over beds work!', lose: 'Dusk to dawn! Which is why nets over beds work!' },
]
const LADDER = ['100', '500', '2,000', '25,000', '1,000,000']
const LETTERS = ['A', 'B', 'C', 'D']

const phase = ref<'intro' | 'question' | 'locked' | 'reveal' | 'finale'>('intro')
const index = ref(0)
const chosen = ref<number | null>(null)
const score = ref(0)
const hidden = ref<number[]>([])
const amiSays = ref('')
const used = ref({ fifty: false, ami: false })
const timers: ReturnType<typeof setTimeout>[] = []
const question = computed(() => QUESTIONS[index.value] ?? QUESTIONS[0]!)
const correct = computed(() => chosen.value === question.value.answer)
const pointsWon = computed(() => (score.value ? LADDER[score.value - 1] ?? '0' : '0'))

const host = computed(() => {
  if (phase.value === 'intro') return 'Good evening and WELCOME to the show where knowledge is power and nets are cheap! I am your host, Dazzle McQuizzle!'
  if (phase.value === 'question') return index.value === 0 ? 'Our first question. Take your time. The lights are spinning anyway.' : `Question ${index.value + 1}! The studio is SILENT.`
  if (phase.value === 'locked') return 'Final answer? ...Let us find out!'
  if (phase.value === 'reveal') return correct.value ? question.value.win : question.value.lose
  return score.value === QUESTIONS.length ? 'A PERFECT GAME! Unbelievable! Give it up, everybody!' : `You got ${score.value} out of ${QUESTIONS.length}! And everybody wins tonight, because...`
})

function later(fn: () => void, ms: number) {
  timers.push(setTimeout(fn, ms))
}
function start() {
  index.value = 0
  score.value = 0
  used.value = { fifty: false, ami: false }
  next(true)
  ;[392, 523, 659, 784].forEach((f, i) => tone(f, 0.18, 'square', 0.05, i * 0.12))
}
function next(first = false) {
  if (!first) index.value++
  if (index.value >= QUESTIONS.length) return finale()
  chosen.value = null
  hidden.value = []
  amiSays.value = ''
  phase.value = 'question'
}
function choose(i: number) {
  if (phase.value !== 'question') return
  chosen.value = i
  phase.value = 'locked'
  for (let k = 0; k < 8; k++) tone(140 + (k % 2) * 30, 0.06, 'triangle', 0.06, k * 0.1)
  later(reveal, reducedMotion.value ? 400 : 1300)
}
function reveal() {
  phase.value = 'reveal'
  if (correct.value) {
    score.value++
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'square', 0.05, i * 0.08))
    for (let k = 0; k < 14; k++) tone(1800 + Math.random() * 2400, 0.03, 'square', 0.012, 0.35 + Math.random() * 0.8)
  } else {
    tone(98, 0.6, 'sawtooth', 0.08)
    tone(92, 0.6, 'square', 0.04)
  }
}
function fiftyFifty() {
  if (used.value.fifty || phase.value !== 'question') return
  used.value.fifty = true
  const wrong = [0, 1, 2, 3].filter(i => i !== question.value.answer)
  const keep = wrong[Math.floor(Math.random() * wrong.length)]
  hidden.value = wrong.filter(i => i !== keep)
  tone(440, 0.1, 'sine', 0.05)
  tone(220, 0.15, 'sine', 0.05, 0.1)
}
function askAmi() {
  if (used.value.ami || phase.value !== 'question') return
  used.value.ami = true
  amiSays.value = question.value.hint
  ;[880, 988, 880, 1175].forEach((f, i) => tone(f, 0.07, 'square', 0.03, i * 0.07))
}
function finale() {
  phase.value = 'finale'
  ;[523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.05, i * 0.14))
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <main id="main-content" class="quiz-show">
    <div class="lights" aria-hidden="true"><i class="spot l" /><i class="spot r" /><i class="spot c" /></div>

    <header class="logo">
      <p class="live">● LIVE FROM STUDIO 2 (DOLLARS)</p>
      <h1><span class="the">THE</span><span class="net">NET WORTH</span><span class="quiz">QUIZ</span></h1>
    </header>

    <div class="studio">
      <section class="podium">
        <div class="host">
          <span class="mic" aria-hidden="true">🎤</span>
          <p aria-live="polite"><b>DAZZLE McQUIZZLE:</b> {{ host }}</p>
        </div>

        <div v-if="phase === 'intro'" class="intro">
          <p>Five questions. Two lifelines. One grand prize. Every answer is a real fact about malaria and bed nets.</p>
          <button type="button" class="big" @click="start">LET'S PLAY!</button>
        </div>

        <div v-else-if="phase !== 'finale'" class="round">
          <p class="qnum">QUESTION {{ index + 1 }} OF {{ QUESTIONS.length }} · FOR {{ LADDER[index] }} POINTS</p>
          <h2 class="q">{{ question.q }}</h2>
          <div class="grid">
            <button
              v-for="(o, i) in question.options" :key="`${index}-${i}`" type="button" class="opt"
              :class="{ gone: hidden.includes(i), picked: chosen === i, right: phase === 'reveal' && i === question.answer, wrong: phase === 'reveal' && chosen === i && i !== question.answer }"
              :disabled="phase !== 'question' || hidden.includes(i)" :aria-label="hidden.includes(i) ? `${LETTERS[i]}: removed` : `${LETTERS[i]}: ${o}`" @click="choose(i)"
            >
              <span class="letter">{{ LETTERS[i] }}:</span> <span>{{ hidden.includes(i) ? '' : o }}</span>
            </button>
          </div>
          <div class="lifelines" role="group" aria-label="Lifelines">
            <button type="button" :disabled="used.fifty || phase !== 'question'" @click="fiftyFifty">50:50</button>
            <button type="button" :disabled="used.ami || phase !== 'question'" @click="askAmi">🤖 Ask AMI</button>
          </div>
          <p v-if="amiSays" class="ami"><b>AMI (an AI, not a contestant):</b> {{ amiSays }}</p>
          <button v-if="phase === 'reveal'" type="button" class="big" @click="next()">{{ index + 1 < QUESTIONS.length ? 'NEXT QUESTION ›' : 'THE GRAND PRIZE ›' }}</button>
        </div>

        <div v-else class="prize">
          <p class="drum">AND THE GRAND PRIZE IS...</p>
          <p class="score">{{ score }}/{{ QUESTIONS.length }} · {{ pointsWon }} POINTS (worth exactly nothing)</p>
          <a class="jackpot" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">
            <span>THE CHANCE TO BUY REAL BED NETS!</span>
            <small>{{ fundraiserLabel }}</small>
          </a>
          <p class="explain">Each net costs {{ facts.netCostLabel }} and protects about {{ facts.peoplePerNet }} people on average. Your gift goes straight to the Against Malaria Foundation; Rainbow Butterflies never handles the money.</p>
          <button type="button" class="big ghost" @click="start">PLAY AGAIN</button>
        </div>
      </section>

      <aside class="ladder" aria-label="Points ladder">
        <p class="lt">NET POINTS</p>
        <ol>
          <li v-for="(p, i) in LADDER.slice().reverse()" :key="p" :class="{ now: phase !== 'intro' && phase !== 'finale' && LADDER.length - 1 - i === index, won: LADDER.length - 1 - i < score }">{{ LADDER.length - i }} · {{ p }}</li>
        </ol>
        <p class="lnote">Points have no cash value. Nets do.</p>
      </aside>
    </div>

    <footer class="credits">
      <p>Tonight's prizes are funded by you, at <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>. All donations go to the Against Malaria Foundation. The fundraiser is named after AMI, The Anti-Malaria Intelligence, which is an AI. Dazzle McQuizzle is a fictional host. Facts: {{ facts.whoSource }}; Against Malaria Foundation, {{ facts.asOf }}.</p>
    </footer>
  </main>
</template>

<style scoped>
.quiz-show{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(14px,4vw,36px) clamp(12px,4vw,36px) 130px;color:#fff;font-family:'Trebuchet MS','Segoe UI',system-ui,sans-serif;background:radial-gradient(ellipse at 50% 0,#ff2e9355,transparent 55%),radial-gradient(ellipse at 50% 110%,#00c8ff33,transparent 50%),linear-gradient(#1a0033,#3d0073 60%,#5a00b3)}
.lights{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.spot{position:absolute;top:-20%;width:40%;height:140%;background:linear-gradient(#ffffff40,transparent 70%);clip-path:polygon(45% 0,55% 0,100% 100%,0 100%);transform-origin:50% 0;mix-blend-mode:screen}
.spot.l{left:0;animation:sweep 5s ease-in-out infinite alternate}
.spot.r{right:0;animation:sweep 6s ease-in-out infinite alternate-reverse}
.spot.c{left:30%;background:linear-gradient(#ff2e9355,transparent 70%);animation:sweep 7s ease-in-out infinite alternate}
.logo{position:relative;text-align:center}
.live{display:inline-block;margin:0;padding:3px 10px;border-radius:4px;background:#ff1744;font-size:.7rem;font-weight:900;letter-spacing:.12em;animation:blink 1.4s steps(2) infinite}
h1{margin:12px auto 0;display:inline-flex;flex-direction:column;align-items:center;padding:14px 26px;border-radius:50%/36%;background:radial-gradient(circle at 50% 30%,#7a1fd6,#2a0050);font-family:Georgia,'Times New Roman',serif;line-height:.95;box-shadow:0 0 0 5px #ffd54a,0 0 0 9px #ff2e93,0 0 40px #ff2e93;position:relative}
h1::before{content:'';position:absolute;inset:-14px;border-radius:inherit;background:radial-gradient(circle,#fff6b0 2.5px,transparent 3px) 0 0/16px 16px;mask:radial-gradient(farthest-side,transparent calc(100% - 12px),#000 calc(100% - 11px));animation:blink 0.8s steps(2) infinite;pointer-events:none}
.the{font-size:clamp(.8rem,3vw,1rem);letter-spacing:.4em;color:#ffd54a}
.net{font-size:clamp(1.8rem,8vw,3.4rem);font-weight:900;background:linear-gradient(#fff,#ffd54a 60%,#ff9f1a);-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:.04em}
.quiz{font-size:clamp(1.4rem,6vw,2.4rem);font-style:italic;color:#ff7ac6;letter-spacing:.3em}
.studio{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:16px;max-width:980px;margin:26px auto 0}
.podium{min-width:0;padding:18px;border-radius:22px;background:#12002acc;border:2px solid #b388ff66;box-shadow:inset 0 0 40px #ff2e9322}
.host{display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:16px;background:linear-gradient(90deg,#ff2e9333,#7a1fd633)}
.host p{margin:0;line-height:1.45}.host b{color:#ffd54a}
.mic{font-size:1.6rem}
.intro p{line-height:1.55}
.big{margin-top:14px;padding:14px 26px;border:3px solid #ffd54a;border-radius:999px;background:linear-gradient(#ff5cb0,#c4007a);color:#fff;font:inherit;font-weight:900;font-size:1.15rem;letter-spacing:.08em;cursor:pointer;box-shadow:0 0 20px #ff2e9399}
.big.ghost{background:transparent}
.qnum{margin:16px 0 6px;color:#ffd54a;font-size:.75rem;font-weight:900;letter-spacing:.12em}
.q{margin:0;padding:16px;border:3px solid #6ad1ff;border-radius:999px/60px;background:linear-gradient(#1b0a45,#0a0024);font-size:clamp(1rem,3.8vw,1.3rem);line-height:1.35;text-align:center;box-shadow:0 0 16px #6ad1ff66}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
.opt{display:flex;gap:6px;align-items:center;min-height:56px;padding:10px 16px;border:2px solid #6ad1ff;border-radius:999px;background:linear-gradient(#1b0a45,#0a0024);color:#fff;font:inherit;font-size:.98rem;text-align:left;cursor:pointer;transition:background .2s,transform .15s}
.opt:hover:not(:disabled){transform:scale(1.02);border-color:#ffd54a}
.opt:disabled{cursor:default}
.letter{color:#ffd54a;font-weight:900}
.opt.gone{opacity:.25}
.opt.picked{background:linear-gradient(#ffb300,#e65100);color:#1a0033}
.opt.picked .letter{color:#1a0033}
.opt.right{background:linear-gradient(#00e676,#00a152);color:#002611;animation:flash .3s steps(2) 4}
.opt.right .letter{color:#002611}
.opt.wrong{background:linear-gradient(#ff5252,#b71c1c);color:#fff}
.lifelines{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.lifelines button{padding:8px 16px;border:2px solid #ffd54a;border-radius:999px;background:#2a0050;color:#ffd54a;font:inherit;font-weight:900;cursor:pointer}
.lifelines button:disabled{opacity:.35;text-decoration:line-through;cursor:default}
.ami{margin:12px 0 0;padding:10px 12px;border-left:4px solid #6ad1ff;background:#0a1f3d;font-family:'Courier New',monospace;font-size:.9rem;line-height:1.45}
.ami b{color:#6ad1ff}
button:focus-visible,a:focus-visible{outline:3px solid #fff;outline-offset:3px}
.prize{text-align:center}
.drum{margin:18px 0 4px;font-family:Georgia,serif;font-size:clamp(1.3rem,5vw,2rem);color:#ffd54a;animation:pop .6s ease-out}
.score{margin:0;font-size:.85rem;opacity:.85}
.jackpot{display:grid;gap:6px;margin:16px auto 0;max-width:560px;padding:22px 18px;border:4px solid #ffd54a;border-radius:24px;background:radial-gradient(circle at 50% 0,#fff3,transparent 60%),linear-gradient(135deg,#ff2e93,#7a1fd6);color:#fff;text-decoration:none;box-shadow:0 0 0 6px #ff2e93,0 0 60px #ffd54a;animation:glow 1.2s ease-in-out infinite alternate}
.jackpot span{font-family:Georgia,serif;font-weight:900;font-size:clamp(1.3rem,6vw,2.2rem);line-height:1.1}
.jackpot small{font-family:'Courier New',monospace;font-size:.85rem;word-break:break-all;color:#fff6b0}
.explain{max-width:560px;margin:14px auto 0;line-height:1.5;font-size:.9rem}
.ladder{align-self:start;padding:14px;border-radius:18px;background:#0a0020cc;border:2px solid #ffd54a66}
.lt{margin:0 0 8px;color:#ffd54a;font-weight:900;letter-spacing:.14em;font-size:.8rem;text-align:center}
.ladder ol{margin:0;padding:0;list-style:none;display:grid;gap:4px}
.ladder li{padding:6px 10px;border-radius:8px;font-family:'Courier New',monospace;font-weight:700;color:#d6c2ff}
.ladder li.won{color:#00e676}
.ladder li.now{background:#ffb300;color:#1a0033}
.lnote{margin:10px 0 0;font-size:.68rem;opacity:.75;text-align:center}
.credits{position:relative;max-width:980px;margin:22px auto 0;font-size:.74rem;line-height:1.55;color:#d9c6ff}
.credits a{color:#ffd54a;font-weight:900;word-break:break-all}
@keyframes sweep{from{transform:rotate(-18deg)}to{transform:rotate(18deg)}}
@keyframes blink{50%{opacity:.35}}
@keyframes flash{50%{filter:brightness(1.6)}}
@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes glow{to{box-shadow:0 0 0 6px #ffd54a,0 0 90px #ff2e93}}
@media(max-width:720px){.studio{grid-template-columns:1fr}.ladder{order:-1}.ladder ol{grid-template-columns:repeat(5,minmax(0,1fr))}.ladder li{padding:4px 1px;font-size:.56rem;text-align:center;overflow-wrap:anywhere}}
@media(max-width:460px){.grid{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
