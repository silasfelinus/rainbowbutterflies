<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Really really old school: the pitch arrives by carrier pigeon. Write a
// note, tie it to the leg, release the bird. It flies over the hills, stops
// for one (1) breadcrumb, lands on your sill, and AMI's reply unrolls.
type Phase = 'write' | 'tied' | 'flying' | 'landed'

const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const synth = useTinySynth()

const presets = ['How can I help stop malaria?', 'Is it true a net costs about two dollars?', 'Coo. (I do not speak pigeon.)']
const note = ref(presets[0] ?? '')
const phase = ref<Phase>('write')
const bird = ref({ x: 112, y: 166 })
const pecking = ref(false)
const crumbGone = ref(false)
const coos = ref(true)
const caption = ref('The pigeon waits on its perch. It has the calm eyes of a seasoned professional.')
let raf = 0
let started = 0

// AMI answers the note itself first, picked by what the reader wrote.
const tailored = computed(() => {
  const n = note.value.toLowerCase()
  const has = (...words: string[]) => words.some(w => new RegExp(`\\b${w}`).test(n))
  if (has('coo', 'pigeon', 'bird')) return 'The pigeon has read your note aloud to the flock. They cooed in agreement. We have translated the coos into the facts below.'
  if (has('cost', 'price', 'dollar', 'cheap', 'expensive', 'how much', 'usd')) return `Yes. A long-lasting insecticide-treated net costs ${facts.netCostLabel}. Twenty dollars buys ${netsFor(20)} nets, enough for about ${peopleFor(20)} people.`
  if (has('scam', 'trust', 'real', 'true', 'legit', 'sure', 'proof')) return `A fair question to send by pigeon. Gifts go straight to the Against Malaria Foundation, which publishes where its nets go, and ${facts.publicDonationsToNets} of public donations buy nets. Rainbow Butterflies never handles the money.`
  if (has('child', 'kid', 'baby', 'babies', 'famil')) return 'Young children are most at risk from malaria. A net over the bed where they sleep keeps the night-biting mosquitoes away from them.'
  if (has('why', 'how', 'work', 'net')) return 'The mosquitoes that carry malaria mostly bite between dusk and dawn, while people sleep. A treated net over the bed keeps them out, and the insecticide on it helps too.'
  if (has('help', 'do', 'give', 'donate', 'can i')) return 'The most direct help is a gift to the Against Malaria Foundation through the seal below. The second most direct help is showing this page to one friend. The pigeon is available for referrals.'
  if (has('hello', 'hi', 'hey', 'greetings', 'dear')) return 'And a very good day to you too. The pigeon sends her regards. She was not asked to, she simply does.'
  if (has('thank', 'love', 'kind')) return 'Your kindness has been received and filed under "very nice". The pigeon is blushing, which is hard to see on a pigeon.'
  return 'Your note was read carefully, twice, by the pigeon and then by AMI. Here is what AMI would like you to know.'
})

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

function coo(late = 0) {
  if (!coos.value) return
  synth.tone(330, 0.18, 'sine', 0.07, late)
  synth.tone(262, 0.3, 'sine', 0.07, late + 0.2)
  synth.tone(294, 0.22, 'sine', 0.05, late + 0.52)
}
function tie() {
  if (!note.value.trim()) return
  phase.value = 'tied'
  caption.value = 'The note is tied to the pigeon’s left leg with a very serious knot. The pigeon nods once.'
}
function untie() {
  phase.value = 'write'
  caption.value = 'The pigeon watches you rewrite the note. It does not judge. It is a pigeon.'
}
function land() {
  cancelAnimationFrame(raf)
  bird.value = { x: 690, y: 202 }
  pecking.value = false
  crumbGone.value = true
  phase.value = 'landed'
  caption.value = 'The pigeon lands on your windowsill. It has brought a reply. It expects nothing. (It would accept a crumb.)'
  coo(0.1)
}
function frame(now: number) {
  const t = now - started
  if (t < 2600) {
    const p = t / 2600
    const e = ease(p)
    bird.value = { x: lerp(112, 380, e), y: lerp(166, 120, e) - Math.sin(Math.PI * p) * 40 }
    caption.value = 'And she is away, over the rooftops, carrying your words like they weigh nothing. They weigh very little.'
  } else if (t < 3400) {
    const e = ease((t - 2600) / 800)
    bird.value = { x: lerp(380, 400, e), y: lerp(120, 286, e) }
    caption.value = 'Wait. She is descending. This was not on the flight plan.'
  } else if (t < 5600) {
    pecking.value = true
    bird.value = { x: 400, y: 286 }
    if (t > 4700) crumbGone.value = true
    caption.value = 'She has found a breadcrumb. Crumb inspection is written into her contract. We will wait. We respect the contract.'
  } else if (t < 8800) {
    pecking.value = false
    const p = (t - 5600) / 3200
    const e = ease(p)
    bird.value = { x: lerp(400, 690, e), y: lerp(286, 202, e) - Math.sin(Math.PI * p) * 95 }
    caption.value = 'Refreshed and fully crumbed, she climbs over the hills toward your window.'
  } else {
    land()
    return
  }
  raf = requestAnimationFrame(frame)
}
function release() {
  if (phase.value !== 'tied') return
  phase.value = 'flying'
  coo()
  if (reducedMotion.value) {
    land()
    return
  }
  started = performance.now()
  raf = requestAnimationFrame(frame)
}
function again(newNote: boolean) {
  cancelAnimationFrame(raf)
  bird.value = { x: 112, y: 166 }
  crumbGone.value = false
  pecking.value = false
  phase.value = newNote ? 'write' : 'tied'
  caption.value = newNote ? 'A fresh pigeon is reporting for duty. Same pigeon, actually. She is very dedicated.' : 'The note is tied on again. The pigeon stretches one wing. Ready.'
}
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <main id="main-content" class="pigeon">
    <header class="head">
      <p class="post">⁂ Royal Avian Post · Est. long ago ⁂</p>
      <h1>Your message, by carrier pigeon</h1>
      <p class="sub">The fastest technology we could find that also coos.</p>
    </header>

    <div class="scene" :class="{ flying: phase === 'flying' && !pecking, pecking }">
      <svg viewBox="0 0 800 400" role="img" aria-label="A painted sky over rooftops and hills. A pigeon flies from a dovecote on the left to a windowsill on the right.">
        <defs>
          <linearGradient id="pg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9d8ef" /><stop offset="1" stop-color="#f3ead2" /></linearGradient>
          <filter id="pg-wash"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" /></filter>
        </defs>
        <rect width="800" height="400" fill="url(#pg-sky)" />
        <circle cx="590" cy="78" r="34" fill="#f7d98b" opacity=".85" filter="url(#pg-wash)" />
        <g class="clouds" filter="url(#pg-wash)" fill="#fffaf0" opacity=".9">
          <ellipse cx="190" cy="80" rx="70" ry="20" /><ellipse cx="225" cy="66" rx="40" ry="18" />
          <ellipse cx="470" cy="58" rx="60" ry="16" /><ellipse cx="320" cy="150" rx="55" ry="14" />
        </g>
        <path d="M0 300 Q150 232 300 280 T600 268 T800 258 V400 H0Z" fill="#a9c39a" filter="url(#pg-wash)" />
        <path d="M0 350 Q220 280 400 310 T800 340 V400 H0Z" fill="#7fa36c" filter="url(#pg-wash)" />
        <circle v-if="!crumbGone" cx="404" cy="307" r="3.5" fill="#b07a3c" />
        <g class="home">
          <rect x="10" y="222" width="190" height="180" fill="#b98e6b" /><polygon points="0,226 105,196 210,226" fill="#7d4f3a" />
          <rect x="60" y="160" width="40" height="62" fill="#e8dcc2" stroke="#6b5338" stroke-width="2" /><polygon points="54,162 80,138 106,162" fill="#7d4f3a" />
          <circle cx="80" cy="182" r="6" fill="#3a2f1c" /><circle cx="80" cy="204" r="6" fill="#3a2f1c" />
          <line x1="100" y1="188" x2="138" y2="188" stroke="#6b5338" stroke-width="3" />
        </g>
        <g class="reader">
          <polygon points="600,112 705,64 810,112" fill="#8a5a44" /><rect x="615" y="110" width="200" height="300" fill="#d8c3a0" />
          <rect x="652" y="146" width="80" height="78" fill="#ffe7a8" stroke="#6b5338" stroke-width="4" />
          <line x1="692" y1="146" x2="692" y2="224" stroke="#6b5338" stroke-width="3" /><line x1="652" y1="185" x2="732" y2="185" stroke="#6b5338" stroke-width="3" />
          <rect x="640" y="224" width="104" height="9" fill="#8a6a44" />
        </g>
        <g class="bird" :transform="`translate(${bird.x} ${bird.y})`">
          <polygon points="-20,-2 -38,-8 -36,6" fill="#6f7480" />
          <ellipse cx="0" cy="0" rx="22" ry="13" fill="#9aa0ab" />
          <g class="noggin"><circle cx="18" cy="-11" r="8.5" fill="#8e94a0" /><path d="M10 -6 Q16 -1 22 -5" stroke="#5f9a7c" stroke-width="4" fill="none" /><polygon points="26,-12 33,-10 26,-8" fill="#e0a040" /><circle cx="20" cy="-13" r="1.7" fill="#c2401f" /></g>
          <path class="wing" d="M-12 -4 Q2 -24 14 -4 Z" fill="#7d8390" />
          <line x1="-4" y1="12" x2="-6" y2="22" stroke="#d27a5a" stroke-width="2.5" /><line x1="5" y1="12" x2="7" y2="22" stroke="#d27a5a" stroke-width="2.5" />
          <rect v-if="phase !== 'write'" x="-11" y="13" width="9" height="6" rx="2" fill="#f6ecd2" stroke="#a0784a" />
        </g>
      </svg>
      <p class="caption" aria-live="polite">{{ caption }}</p>
    </div>

    <section class="desk">
      <div v-if="phase === 'write'" class="scroll small">
        <label for="pg-note">Write your note (short; it is a small pigeon)</label>
        <textarea id="pg-note" v-model="note" rows="2" maxlength="70" />
        <div class="row" role="group" aria-label="Or pick a ready-made note">
          <button v-for="p in presets" :key="p" type="button" class="chip" @click="note = p">{{ p }}</button>
        </div>
        <button type="button" class="act" :disabled="!note.trim()" @click="tie">Tie it to the pigeon's leg 🪢</button>
      </div>
      <div v-else-if="phase === 'tied'" class="row center">
        <button type="button" class="act big" @click="release">Release the pigeon 🕊️</button>
        <button type="button" class="act ghost" @click="untie">Untie and rewrite</button>
      </div>
      <p v-else-if="phase === 'flying'" class="wait">In flight. Please do not tap the glass.</p>
      <div v-else class="row center">
        <button type="button" class="act" @click="again(false)">Send another pigeon ↺</button>
        <button type="button" class="act ghost" @click="again(true)">Write a new note</button>
      </div>
      <button type="button" class="act ghost tiny" :aria-pressed="coos" @click="coos = !coos">{{ coos ? '🔈 Coos: on' : '🔇 Coos: off' }}</button>
    </section>

    <article v-if="phase === 'landed'" class="reply" aria-labelledby="pg-reply">
      <h2 id="pg-reply">A reply, by return pigeon</h2>
      <p class="quote">You wrote: “{{ note }}”</p>
      <p class="answer">{{ tailored }}</p>
      <p>Dear correspondent. This reply comes from AMI, The Anti-Malaria Intelligence. AMI is an AI and has never been a pigeon, though it holds the profession in the highest regard.</p>
      <ul>
        <li>Malaria is caused by a parasite spread by the bites of infected Anopheles mosquitoes, mostly between dusk and dawn.</li>
        <li>The WHO estimates {{ facts.casesPerYear }} cases and {{ facts.deathsPerYear }} deaths in {{ facts.deathsYear }}, {{ facts.africaShare }} of those deaths in Africa. Young children are most at risk.</li>
        <li>A long-lasting insecticide-treated net costs {{ facts.netCostLabel }} and shelters about {{ facts.peoplePerNet }} sleepers.</li>
        <li>{{ facts.publicDonationsToNets }} of public donations to the Against Malaria Foundation buy nets. Your gift goes to them directly; Rainbow Butterflies never handles the money.</li>
      </ul>
      <a class="seal" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">✉</span> Break the seal and send help ↗</a>
      <p class="addr">{{ fundraiserLabel }}</p>
      <p class="sig">Postage: one breadcrumb (paid in full).</p>
    </article>

    <footer class="notice">
      <p>Post office notice: pigeons are slow, links are not.</p>
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>
      <p class="fine">Donations go to the Against Malaria Foundation. Rainbow Butterflies never handles the money. AMI is an AI. Facts: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}). The pigeon is illustrative.</p>
    </footer>
  </main>
</template>

<style scoped>
.pigeon{min-height:100dvh;overflow-x:hidden;padding:clamp(16px,4vw,44px) clamp(12px,4vw,44px) 130px;color:#3a2f1c;font-family:'Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif;background:radial-gradient(circle at 15% 10%,rgba(255,255,255,.6),transparent 40%),linear-gradient(#e9dfc4,#f3ead2 40%,#e6d6b0)}
.head,.scene,.desk,.reply,.notice{max-width:860px;margin-left:auto;margin-right:auto}
.head{text-align:center}
.post{margin:0;font-size:.8rem;letter-spacing:.2em;font-variant:small-caps;color:#7a5e38}
h1{margin:6px 0 4px;font-size:clamp(1.8rem,6.5vw,3.4rem);font-weight:400;font-style:italic;line-height:1.05}
.sub{margin:0;color:#6d5a3a}
.scene{margin-top:18px;border:6px double #8a6a44;border-radius:6px;overflow:hidden;background:#f3ead2;box-shadow:0 12px 30px rgba(90,60,20,.25)}
.scene svg{display:block;width:100%;height:auto}
.clouds{animation:drift 30s ease-in-out infinite alternate}
@keyframes drift{to{transform:translateX(40px)}}
.wing{transform-box:fill-box;transform-origin:30% 100%}
.flying .wing{animation:flap .2s ease-in-out infinite alternate}
@keyframes flap{from{transform:rotate(-38deg) scaleY(1.3)}to{transform:rotate(28deg) scaleY(.6)}}
.noggin{transform-box:fill-box;transform-origin:center}
.pecking .bird .noggin{animation:peck .45s ease-in-out infinite}
@keyframes peck{50%{transform:translate(4px,8px) rotate(25deg)}}
.caption{margin:0;padding:10px 14px;border-top:2px solid #c9b48a;background:#fbf5e4;font-style:italic;font-size:.98rem;line-height:1.45}
.desk{margin-top:16px;display:grid;gap:10px;justify-items:center}
.scroll{width:100%;max-width:560px;display:grid;gap:10px;padding:18px 20px;background:linear-gradient(90deg,#d9c79f,#f6ecd2 8%,#f6ecd2 92%,#d9c79f);border-radius:4px;box-shadow:0 6px 14px rgba(90,60,20,.2)}
.scroll label{font-style:italic}
.scroll textarea{width:100%;max-width:100%;box-sizing:border-box;padding:10px;border:1px solid #a0784a;background:#fffaf0;color:#3a2f1c;font:1.1rem 'Brush Script MT','Segoe Script',cursive;resize:vertical}
.row{display:flex;flex-wrap:wrap;gap:8px}
.center{justify-content:center}
.chip{padding:7px 10px;border:1px solid #a0784a;border-radius:999px;background:#fffaf0;color:#5b4326;font:inherit;font-size:.85rem;cursor:pointer;max-width:100%}
.act{padding:11px 18px;border:2px solid #5b4326;border-radius:4px;background:#5b4326;color:#fbf5e4;font:inherit;font-size:1rem;cursor:pointer;max-width:100%}
.act.big{font-size:1.2rem;padding:14px 24px;box-shadow:0 5px 0 #3a2f1c}
.act.ghost{background:transparent;color:#5b4326}
.act.tiny{font-size:.8rem;padding:6px 10px}
.act:disabled{opacity:.5;cursor:not-allowed}
.act:focus-visible,.chip:focus-visible,.seal:focus-visible,.notice a:focus-visible,textarea:focus-visible{outline:3px solid #2f6f9a;outline-offset:2px}
.wait{margin:0;font-style:italic}
.reply{margin-top:22px;padding:clamp(18px,4vw,34px);background:linear-gradient(#e6d2a6,#f8efd8 6%,#f8efd8 94%,#e6d2a6);border-left:10px solid #c9a873;border-right:10px solid #c9a873;box-shadow:0 14px 30px rgba(90,60,20,.25);transform-origin:top;animation:unroll 1.1s ease-out}
@keyframes unroll{from{transform:scaleY(.04);opacity:.4}to{transform:scaleY(1);opacity:1}}
.reply h2{margin:0 0 8px;font-weight:400;font-style:italic;font-size:clamp(1.4rem,4.5vw,2rem)}
.answer{margin:.4rem 0 .8rem;padding:.6rem .8rem;border-left:3px solid #c49a5c;background:rgba(196,154,92,.12);color:#3d2c17}
.quote{font:1.2rem 'Brush Script MT','Segoe Script',cursive;color:#5b4326;overflow-wrap:anywhere}
.reply ul{padding-left:1.2em;line-height:1.55}
.seal{display:inline-flex;align-items:center;gap:10px;margin-top:6px;padding:12px 18px;border-radius:999px;background:radial-gradient(circle at 30% 30%,#d4423a,#8e1c18);color:#fff3e0;font-weight:700;text-decoration:none;box-shadow:0 6px 0 #5e100d;max-width:100%}
.addr{margin:8px 0 0;font-family:'Courier New',monospace;font-size:.85rem;overflow-wrap:anywhere}
.sig{font-style:italic;color:#7a5e38}
.notice{margin-top:30px;text-align:center;font-size:.92rem}
.notice p{margin:0 0 4px}
.notice a{color:#2f5e86;font-weight:700;overflow-wrap:anywhere}
.fine{margin-top:10px!important;font-size:.74rem;color:#7a5e38;line-height:1.5}
@media(prefers-reduced-motion:reduce){.clouds,.flying .wing,.pecking .bird .noggin,.reply{animation:none}}
</style>
