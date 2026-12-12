<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

// Olde proclamation: break the royal wax seal, the scroll unrolls, the town
// crier's bell rings on request, and a small jester heckles mosquitoes.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

const cracking = ref(false)
const opened = ref(false)
const ringing = ref(false)
const heckle = ref('')
const heckles = ref(0)
const jesterHop = ref(false)
const timers: ReturnType<typeof setTimeout>[] = []
const proclamation = ref<HTMLElement | null>(null)

// The seal button disappears once broken, so carry keyboard focus to the text.
watch(opened, async (isOpen) => {
  if (!isOpen) return
  await nextTick()
  proclamation.value?.focus()
})

const insults = [
  'Thou buzzing knave!',
  'Begone, thou whining bodkin of the night!',
  'Thou art naught but a needle with ambitions!',
  'Fie! Go bite yon net and weep!',
  'Thy wings are loud and thy manners worse!',
  'Thou unwashed sip of a gnat!',
  'Hark, it whineth! Hark, it fleeth!',
  'I have seen braver flies in my soup, sirrah!',
]

function later(fn: () => void, ms: number) { timers.push(setTimeout(fn, ms)) }

function breakSeal() {
  if (cracking.value) return
  cracking.value = true
  tone(90, 0.12, 'square', 0.05)
  tone(60, 0.2, 'triangle', 0.06, 0.06)
  if (reducedMotion.value) opened.value = true
  else later(() => { opened.value = true }, 650)
}

function ringBell() {
  if (ringing.value) return
  ringing.value = true
  for (let i = 0; i < 3; i++) {
    const d = i * 0.7
    tone(523, 1.4, 'sine', 0.09, d)
    tone(523 * 2.76, 0.8, 'sine', 0.03, d)
    tone(523 * 5.4, 0.4, 'sine', 0.015, d)
  }
  later(() => { ringing.value = false }, 2200)
}

function jest() {
  heckle.value = insults[heckles.value % insults.length]!
  heckles.value++
  tone(700 + Math.random() * 300, 0.08, 'square', 0.04)
  tone(1100, 0.08, 'square', 0.04, 0.09)
  if (!reducedMotion.value) {
    jesterHop.value = false
    later(() => { jesterHop.value = true }, 10)
    later(() => { jesterHop.value = false }, 520)
  }
}

// The Siege of Kindness: aim the catapult, mind the wind, and loose a rolled
// net onto each hut in the village. Missing just covers a neighbour sooner.
const HUTS = 5
const power = ref(3)
const wind = ref(0)
const covered = ref<boolean[]>(Array.from({ length: HUTS }, () => false))
const flying = ref(false)
const landing = ref<number | null>(null)
const shots = ref(0)
const herald = ref('Set thy pull and loose a Nette upon the village.')
const allCovered = computed(() => covered.value.every(Boolean))
const windLabel = computed(() => wind.value === 0 ? 'still' : wind.value > 0 ? 'blowing toward the far huts' : 'blowing back toward the castle')

function newWind() {
  wind.value = Math.floor(Math.random() * 3) - 1
}

function loose() {
  if (flying.value || allCovered.value) return
  const spot = Math.min(HUTS, Math.max(1, power.value + wind.value)) - 1
  shots.value++
  landing.value = spot
  flying.value = true
  tone(160, 0.25, 'triangle', 0.06)
  tone(320, 0.18, 'sine', 0.04, 0.2)
  later(() => {
    const already = covered.value[spot]
    covered.value[spot] = true
    flying.value = false
    tone(already ? 300 : 660, 0.15, 'sine', 0.05)
    herald.value = allCovered.value
      ? `Every hut sleepeth safe, in ${shots.value} shots. Huzzah!`
      : already
        ? `Hut ${spot + 1} already had a Nette. The wind is a fickle knave.`
        : `A Nette upon hut ${spot + 1}! Its sleepers rest easier.`
    newWind()
  }, reducedMotion.value ? 0 : 900)
}

function resetSiege() {
  covered.value = covered.value.map(() => false)
  shots.value = 0
  herald.value = 'The village awaiteth more Nettes. (A new village, for the sake of the game.)'
  newWind()
}

onMounted(newWind)
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <main id="main-content" class="medieval">
    <header class="crest">
      <svg class="shield" viewBox="0 0 120 150" role="img" aria-label="Coat of arms: a shield of crimson and gold bearing a net, beneath a crown">
        <defs>
          <pattern id="med-net" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0 H8 M0 0 V8" stroke="#f3d27a" stroke-width="1.2" />
          </pattern>
          <clipPath id="med-shield"><path d="M10 22 H110 V80 Q110 128 60 146 Q10 128 10 80Z" /></clipPath>
        </defs>
        <path d="M38 4 l8 12 l14 -14 l14 14 l8 -12 v16 h-44z" fill="#d4a63a" stroke="#6b4a10" stroke-width="1.5" />
        <g clip-path="url(#med-shield)">
          <rect x="0" y="0" width="60" height="150" fill="#8b1a1a" />
          <rect x="60" y="0" width="60" height="150" fill="#1d3b6b" />
          <path d="M20 120 Q60 30 100 120Z" fill="url(#med-net)" />
          <path d="M20 120 Q60 30 100 120" fill="none" stroke="#f3d27a" stroke-width="2.5" />
        </g>
        <path d="M10 22 H110 V80 Q110 128 60 146 Q10 128 10 80Z" fill="none" stroke="#d4a63a" stroke-width="4" />
      </svg>
      <p class="banner">SOMNVS · TVTVS</p>
      <h1><span>Hear ye,</span> hear ye!</h1>
      <p class="sub">A Royall Proclamation concerning the Wickednesse of the Night-Biting Gnat</p>
      <button type="button" class="bell" :class="{ ring: ringing }" @click="ringBell">
        <span aria-hidden="true">🔔</span> {{ ringing ? 'Ding! Dong! Ding!' : 'Ring the town crier\'s bell' }}
      </button>
    </header>

    <section class="scroll-wrap" aria-labelledby="procl-title">
      <h2 id="procl-title" class="visually-hidden">The proclamation</h2>
      <div class="rod" aria-hidden="true" />
      <div class="scroll" :class="{ open: opened }">
        <div v-if="!opened" class="sealed">
          <p>By Order of the Crowne. To be opened by any goode soul.</p>
          <button type="button" class="seal" :class="{ crack: cracking }" aria-label="Break the royal wax seal" @click="breakSeal">
            <span class="half l" aria-hidden="true" /><span class="half r" aria-hidden="true" />
            <span class="sigil" aria-hidden="true">N</span>
          </button>
          <p class="press">Press the seale to break it.</p>
        </div>

        <article v-else ref="proclamation" class="text" tabindex="-1">
          <p class="first">
            <span class="dropcap" aria-hidden="true"><svg viewBox="0 0 80 80"><rect x="3" y="3" width="74" height="74" fill="#1d3b6b" stroke="#d4a63a" stroke-width="4" /><path d="M8 70 q14 -20 4 -40 q-6 -14 10 -22 M72 10 q-14 20 -4 40 q6 14 -10 22" fill="none" stroke="#5f8f3a" stroke-width="3" /><circle cx="14" cy="16" r="3" fill="#c0392b" /><circle cx="66" cy="64" r="3" fill="#c0392b" /><text x="40" y="58" text-anchor="middle" font-size="50" fill="#f3d27a" font-family="Georgia, serif" font-weight="700">W</text></svg></span>
            <span class="visually-hidden">W</span>hereas a most foule and treacherous Gnatte, the <em>Anopheles</em>, doth creep forth betwixt Dusk and Dawne to bite the sleeping Subjects of this and every Realm, and doth carry within it a Parasite, whereby cometh the Ague men call <b>Malaria</b>;
          </p>
          <p>And Whereas the learnèd Scribes of the {{ facts.whoSource }} have reckoned that in the Yeare of Our Lord {{ facts.deathsYear }} there were some {{ facts.casesPerYear }} Cases thereof, and {{ facts.deathsPerYear }} Soules lost, of whom {{ facts.africaShare }} dwelt in Africa, and that the Young Children are most grievously at Hazard;</p>
          <p>And Whereas there existeth a Shield most humble, namely the <b>Long-Lasting Netting, steepèd in Insecticide</b>, which hung above a Bed doth turn the Gnatte away, and which costeth but {{ facts.netCostLabel }}, and sheltereth some {{ facts.peoplePerNet }} Sleepers apiece; and that such Tools did preserve an estimated {{ facts.livesSavedByTools }} Lives in that same Yeare;</p>
          <p class="decree">It is therefore <b>DECREED</b> that every goode Subject may furnish Nettes unto the Realm by way of the Fundraiser of AMI (which is an Artificiall Intelligence: a thinking Engine, and no Wizard), and that all Coin so given goeth wholly unto the Against Malaria Foundation, whereof {{ facts.publicDonationsToNets }} of publick Gifts be spent upon Nettes. The House of Rainbow Butterflies toucheth not one Penny.</p>
          <a class="fealty" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Swear fealty to the Net ⚔</a>
          <p class="addr">{{ fundraiserLabel }}</p>
          <p class="signed">Given under Our Hand and Seale. God save the Sleepers.</p>
        </article>
      </div>
      <div class="rod" aria-hidden="true" />
    </section>

    <aside class="court" aria-label="The court jester">
      <button type="button" class="jester" :class="{ hop: jesterHop }" @click="jest">
        <span aria-hidden="true">🃏</span><span class="jlabel">Bid the jester heckle the mosquitoes</span>
      </button>
      <p class="bubble" aria-live="polite">{{ heckle || 'The jester awaiteth thy command, and also a sandwich.' }}</p>
      <p class="count">Gnattes insulted this day: {{ heckles }}</p>
    </aside>

    <section class="siege" aria-labelledby="siege-title">
      <h2 id="siege-title">The Siege of Kindness</h2>
      <p class="siege-sub">Our only catapult flingeth Nettes. Aim for each hut in the village.</p>
      <div class="field" aria-hidden="true">
        <span class="catapult" :class="{ fire: flying }">🏰</span>
        <span
          v-if="flying && landing !== null" class="net-shot" :style="{ '--to': `${(landing + 1) * 15 + 10}%` }"
        >🕸️</span>
        <span v-for="(c, i) in covered" :key="i" class="hut" :class="{ netted: c }" :style="{ left: `${(i + 1) * 15 + 10}%` }">
          <span class="roof">🛖</span><span v-if="c" class="canopy" />
        </span>
      </div>
      <div class="aim">
        <label>
          <span>Pull: {{ power }} of {{ HUTS }}</span>
          <input v-model.number="power" type="range" min="1" :max="HUTS" step="1" aria-label="Catapult pull, from the nearest hut to the farthest">
        </label>
        <p class="wind">Wind: {{ windLabel }}</p>
        <button v-if="!allCovered" type="button" class="loose" :disabled="flying" @click="loose">Loose the Nette!</button>
        <button v-else type="button" class="loose" @click="resetSiege">Another village</button>
      </div>
      <p class="herald" aria-live="polite">{{ herald }}</p>
      <p class="siege-note">In truth each Nette costeth {{ facts.netCostLabel }} and is delivered by the Against Malaria Foundation and its partners, not by catapult.</p>
    </section>

    <footer class="fine">
      <p>The {{ facts.fundraiserName }} fundraiser hath raised {{ facts.fundraiserRaised }} for {{ facts.fundraiserNets }} Nettes since {{ facts.fundraiserSince }}. Its address, for Messengers: <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>. Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).</p>
    </footer>
  </main>
</template>

<style scoped>
.medieval{position:relative;min-height:100dvh;overflow-x:hidden;padding:clamp(20px,5vw,52px) clamp(12px,4vw,40px) 140px;background:radial-gradient(circle at 50% 0,#8a2a2a,#4a0f0f 60%,#2a0707);color:#2c1a0b;font-family:'Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif}
.crest{display:grid;justify-items:center;text-align:center;color:#f3e3bf;max-width:760px;margin:0 auto}
.shield{width:clamp(90px,22vw,130px);height:auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}
.banner{margin:-6px 0 0;padding:3px 18px;background:#f3e3bf;color:#6b1d1d;font:700 .75rem Georgia,serif;letter-spacing:.3em;clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%)}
h1{margin:14px 0 4px;font-family:'Old English Text MT','Luminari','Blackadder ITC',fantasy,Georgia,serif;font-weight:400;font-size:clamp(2.4rem,10vw,4.6rem);line-height:1;color:#f3d27a;text-shadow:0 3px 0 #2a0707}
h1 span{color:#fff3d6}
.sub{margin:0;font-style:italic;color:#e8cfa0;font-size:clamp(.9rem,3vw,1.05rem)}
.bell{margin-top:14px;padding:10px 18px;border:2px solid #d4a63a;border-radius:999px;background:#2a0707;color:#f3d27a;font:700 .9rem Georgia,serif;cursor:pointer}
.bell.ring span{display:inline-block;animation:swing .35s ease-in-out infinite alternate}
.scroll-wrap{max-width:720px;margin:28px auto 0;display:grid}
.rod{height:22px;margin:0 -10px;border-radius:11px;background:linear-gradient(#e2c58e,#8a6a34 60%,#5b4420);box-shadow:0 4px 8px rgba(0,0,0,.5);position:relative;z-index:2}
.scroll{max-height:240px;overflow:hidden;padding:20px clamp(16px,5vw,44px);background:radial-gradient(ellipse at 30% 20%,#fbf0d4,#efd9a7 60%,#e2c48a);box-shadow:inset 0 0 40px rgba(120,80,20,.35);transition:max-height 1.6s ease}
.scroll.open{max-height:3000px}
.sealed{display:grid;justify-items:center;gap:10px;text-align:center;font-style:italic}
.sealed p{margin:0}
.press{font-size:.85rem;color:#6b4a20}
.seal{position:relative;width:110px;height:110px;border:0;background:transparent;cursor:pointer;padding:0}
.half{position:absolute;top:0;width:55px;height:110px;background:radial-gradient(circle at 60% 40%,#d6342a,#8b0f0f 70%);transition:transform .6s ease,opacity .6s ease}
.half.l{left:0;border-radius:55px 0 0 55px;clip-path:polygon(0 0,100% 0,85% 30%,100% 55%,80% 75%,100% 100%,0 100%)}
.half.r{right:0;border-radius:0 55px 55px 0;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,20% 75%,0 55%,15% 30%)}
.sigil{position:absolute;inset:0;display:grid;place-items:center;font:700 2.8rem 'Old English Text MT',fantasy,Georgia,serif;color:#5a0606;text-shadow:0 1px 0 #ff8a7a;transition:opacity .3s}
.seal.crack .half.l{transform:translate(-26px,14px) rotate(-24deg);opacity:0}
.seal.crack .half.r{transform:translate(26px,18px) rotate(22deg);opacity:0}
.seal.crack .sigil{opacity:0}
.text{animation:ink 1.2s ease;outline:none}
.text p{margin:0 0 14px;line-height:1.7;font-size:clamp(.98rem,2.8vw,1.1rem)}
.first::after{content:'';display:block;clear:both}
.dropcap{float:left;width:clamp(62px,15vw,80px);margin:4px 10px 0 0}
.dropcap svg{display:block;width:100%;height:auto}
.decree{padding-top:10px;border-top:2px solid #b08a4a}
.fealty{display:inline-block;margin:6px 0 4px;padding:12px 22px;background:#6b1d1d;color:#f3d27a;border:3px double #d4a63a;font:700 1.1rem Georgia,serif;letter-spacing:.06em;text-decoration:none}
.addr{font-family:'Courier New',monospace;font-size:.85rem;color:#6b4a20;word-break:break-all}
.signed{text-align:right;font-style:italic}
.court{max-width:720px;margin:26px auto 0;display:grid;justify-items:center;gap:6px;text-align:center;color:#f3e3bf}
.jester{display:grid;justify-items:center;gap:4px;padding:10px 16px;border:2px dashed #d4a63a;border-radius:16px;background:rgba(0,0,0,.25);color:#f3e3bf;font:700 .85rem Georgia,serif;cursor:pointer}
.jester span:first-child{font-size:2.6rem}
.jester.hop span:first-child{animation:hop .5s ease}
.bubble{margin:0;padding:10px 14px;max-width:min(420px,100%);background:#fff3d6;color:#2c1a0b;border-radius:14px;font-style:italic}
.count{margin:0;font-size:.75rem;color:#e8cfa0}
.siege{max-width:720px;margin:26px auto 0;padding:18px;border:3px double #d4a63a;border-radius:12px;background:rgba(42,7,7,.55);color:#f3e3bf;text-align:center}
.siege h2{margin:0;font:400 clamp(1.6rem,6vw,2.2rem) 'Old English Text MT','Luminari',fantasy,Georgia,serif;color:#f3d27a}
.siege-sub,.siege-note{margin:4px 0 0;font-style:italic;color:#e8cfa0;font-size:.9rem}
.siege-note{margin-top:10px;font-size:.78rem}
.field{position:relative;height:120px;margin:14px 0;border-radius:10px;background:linear-gradient(#5c86b8 0 55%,#4f7a34 55%);overflow:hidden}
.catapult{position:absolute;left:4%;bottom:12px;font-size:2rem}
.catapult.fire{animation:recoil .4s ease}
.hut{position:absolute;bottom:10px;width:40px;margin-left:-20px;font-size:1.8rem;line-height:1}
.roof{position:relative;z-index:1}
.canopy{position:absolute;left:-6px;right:-6px;top:-8px;bottom:-4px;border:2px dashed #fff3d6;border-radius:50% 50% 8px 8px;background:rgba(255,243,214,.18)}
.hut.netted .roof{filter:drop-shadow(0 0 6px #f3d27a)}
.net-shot{position:absolute;left:8%;bottom:30px;font-size:1.4rem;animation:arc .9s ease-in forwards}
.aim{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px}
.aim label{display:grid;gap:4px;font-weight:700}
.aim input{width:min(220px,70vw);accent-color:#d4a63a}
.wind{margin:0;font-style:italic}
.loose{min-height:44px;padding:0 18px;border:3px double #d4a63a;border-radius:8px;background:#6b1d1d;color:#f3d27a;font:700 1rem Georgia,serif;cursor:pointer}
.loose:disabled{opacity:.6;cursor:wait}
.herald{min-height:1.5em;margin:10px 0 0;font-weight:700}
@keyframes arc{0%{left:8%;bottom:30px}50%{bottom:100px}100%{left:var(--to);bottom:34px}}
@keyframes recoil{50%{transform:rotate(-12deg)}}
.fine{max-width:720px;margin:26px auto 0;color:#d9bf92;font-size:.74rem;line-height:1.6;text-align:center}
.fine a{color:#f3d27a;word-break:break-all}
button:focus-visible,a:focus-visible{outline:3px solid #f3d27a;outline-offset:3px}
.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes swing{from{transform:rotate(-18deg)}to{transform:rotate(18deg)}}
@keyframes hop{0%,100%{transform:translateY(0) rotate(0)}40%{transform:translateY(-18px) rotate(-12deg)}70%{transform:translateY(0) rotate(10deg)}}
@keyframes ink{from{opacity:0;filter:blur(2px)}to{opacity:1;filter:none}}
@media(prefers-reduced-motion:reduce){.bell.ring span,.jester.hop span:first-child,.text,.net-shot,.catapult.fire{animation:none}.scroll,.half,.sigil{transition:none}}
</style>
