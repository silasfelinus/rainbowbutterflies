<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

// Extremely rude: a loving comedy roast of the reader. Feed your excuses into
// the Excuse Shredder and get roasted, then fact-checked. Give in for respect.
const { fundraiserUrl, fundraiserLabel, facts, netsFor, peopleFor, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

type Excuse = { id: string; label: string; roast: string; fact: string }

const excuses: Excuse[] = [
  {
    id: 'broke',
    label: 'I am broke',
    roast: 'Broke? You have at least two dollars in loose change hiding in your couch right now. Go dig. We will wait. The couch has been waiting for years.',
    fact: `A long-lasting insecticide-treated net costs ${facts.netCostLabel}. Couch money counts.`,
  },
  {
    id: 'scam',
    label: 'Charity is a scam',
    roast: 'Oh, look at Detective Skeptic, cracking the case of the century from the comfort of their sofa. Put the magnifying glass down, genius.',
    fact: `${facts.publicDonationsToNets} of public donations to the Against Malaria Foundation buy nets. Case closed.`,
  },
  {
    id: 'later',
    label: 'I will do it later',
    roast: 'LATER. You have been saying later since the day you were born. Your houseplants are dead because of later. Your inbox is a crime scene because of later.',
    fact: 'Malaria mosquitoes do not do later. They mostly bite between dusk and dawn. That is tonight.',
  },
  {
    id: 'rights',
    label: 'Mosquitoes have rights',
    roast: 'They have the right to remain HUNGRY. Anything they bite can and will be held against them. Whose side are you even on? Do you send them birthday cards?',
    fact: 'Malaria is caused by a parasite spread by the bites of infected Anopheles mosquitoes. The net just says no. Firmly.',
  },
  {
    id: 'recycle',
    label: 'I already recycle',
    roast: 'Congratulations, you rinsed a yogurt cup. Shall we commission a statue? A small one. Made of the yogurt cup.',
    fact: `Malaria caused an estimated ${facts.deathsPerYear} deaths in ${facts.deathsYear}, most of them young children. Recycle AND donate, overachiever.`,
  },
  {
    id: 'difference',
    label: 'One person cannot make a difference',
    roast: 'Wow. Humble AND wrong. A rare combo. Like pineapple on a sandwich that is also on fire.',
    fact: `The AMI fundraiser has funded ${facts.fundraiserNets} nets so far, one person at a time. You are allowed to be one of them.`,
  },
]

const generic = [
  'That is the weakest excuse we have heard all day, and someone earlier said their goldfish handles their finances.',
  'We ran that excuse through our lab. The lab laughed. Then the lab filed a complaint.',
  'Wow. Did you come up with that yourself, or did a sleepy hamster write it for you?',
  'Bold of you to type that out loud where everyone can see it.',
]

// Typed excuses get a roast that fits, picked by keyword. Still loving, still loud.
const keywordRoasts: { words: string[]; roast: string }[] = [
  { words: ['money', 'cash', 'poor', 'rent', 'bills', 'afford', 'paycheck', 'payday'], roast: 'Money talk, huh? You found money for that third streaming service you forgot you have. Two dollars. We believe in you. Barely.' },
  { words: ['busy', 'time', 'work', 'meeting', 'schedule'], roast: 'Too busy? You have spent longer typing this excuse than the donation takes. We timed it. The stopwatch is disappointed.' },
  { words: ['tired', 'sleepy', 'nap', 'bed'], roast: 'Tired? Fantastic. Then you know exactly how much a good night of sleep is worth. Funny how that works.' },
  { words: ['cat', 'dog', 'pet', 'hamster', 'parrot', 'goldfish'], roast: 'Your pet did not say no. Your pet cannot read. Leave the animal out of this, coward.' },
  { words: ['tomorrow', 'later', 'soon', 'someday', 'weekend'], roast: 'Tomorrow. The magical land where all your good intentions go to retire. It has a pool. Nobody ever leaves.' },
  { words: ['trust', 'scam', 'fake', 'doubt', 'proof'], roast: 'Suspicious? Good. Go read the receipts. Then come back and be wrong somewhere else.' },
  { words: ['mosquito', 'bug', 'insect', 'buzz'], roast: 'Defending the mosquito again. Do they pay you? Is it in blood? Do NOT answer that.' },
  { words: ['already', 'gave', 'donated', 'donate'], roast: 'Already gave? Look at you, collecting good deeds like trading cards. Go on. Complete the set.' },
  { words: ['wifi', 'phone', 'internet', 'battery', 'laptop'], roast: 'Tech trouble, typed on working tech. On the internet. That you are using. Right now. Incredible stuff.' },
]

function roastFor(text: string, fallbackIndex: number) {
  const lower = text.toLowerCase()
  const match = keywordRoasts.find(k => k.words.some(w => new RegExp(`\\b${w}`).test(lower)))
  return match?.roast ?? generic[fallbackIndex % generic.length] ?? 'No.'
}

// The paper strips that fall out of the shredder. Pure decoration.
const STRIPS = 8
const shredding = ref<{ text: string; key: number } | null>(null)
let shredTimer: ReturnType<typeof setTimeout> | undefined
function feedToShredder(text: string) {
  if (reducedMotion.value) return
  shredding.value = { text, key: Date.now() }
  if (shredTimer) clearTimeout(shredTimer)
  shredTimer = setTimeout(() => { shredding.value = null }, 1300)
  if (horn.value) {
    for (let i = 0; i < 6; i++) tone(180 + (i % 2) * 40, 0.05, 'square', 0.03, i * 0.07)
  }
}
onBeforeUnmount(() => { if (shredTimer) clearTimeout(shredTimer) })

const current = ref<{ excuse: string; roast: string; fact: string } | null>(null)
const custom = ref('')
const destroyed = ref(0)
const surrendered = ref(false)
const horn = ref(false)
const shakeKey = ref(0)
const giveLink = ref<HTMLAnchorElement | null>(null)

const dollarsShown = 20
const netsLine = computed(() => `${dollarsShown} dollars = ${netsFor(dollarsShown)} nets = about ${peopleFor(dollarsShown)} people sleeping safer.`)

function blast() {
  if (!horn.value) return
  tone(110, 0.3, 'sawtooth', 0.06)
  tone(98, 0.4, 'sawtooth', 0.05, 0.12)
}

function shred(excuse: Excuse) {
  current.value = { excuse: excuse.label, roast: excuse.roast, fact: excuse.fact }
  feedToShredder(excuse.label)
  destroyed.value++
  shakeKey.value++
  blast()
}

function shredCustom() {
  const text = custom.value.trim().slice(0, 80)
  if (!text) {
    current.value = {
      excuse: '(silence)',
      roast: 'You typed nothing. Bold. Mysterious. Completely useless. Like a screen door on a submarine.',
      fact: `Meanwhile, ${facts.netCostLabel} buys a net. Type that.`,
    }
  } else {
    feedToShredder(text)
    current.value = {
      excuse: text,
      roast: roastFor(text, destroyed.value),
      fact: `About US$${facts.netCostUsd} buys a net that covers about ${facts.peoplePerNet} people. Your excuse covers nobody.`,
    }
  }
  custom.value = ''
  destroyed.value++
  shakeKey.value++
  blast()
}

function surrender() {
  surrendered.value = true
  current.value = null
  void nextTick(() => giveLink.value?.focus())
  if (horn.value) {
    tone(523, 0.15, 'square', 0.05)
    tone(659, 0.15, 'square', 0.05, 0.15)
    tone(784, 0.3, 'square', 0.05, 0.3)
  }
}
</script>

<template>
  <main id="main-content" class="rude" :class="{ respect: surrendered }">
    <div class="tape" aria-hidden="true">ROAST ZONE · NO EXCUSES · ROAST ZONE · NO EXCUSES · ROAST ZONE · NO EXCUSES ·</div>

    <header class="hero">
      <template v-if="!surrendered">
        <h1 class="shout"><span>OH. IT'S YOU.</span><span>STILL NOT DONATED?</span></h1>
        <p class="lede">
          A mosquito-proof net costs {{ facts.netCostLabel }}. That is less than you spent on whatever you are snacking on right now.
          Yes. We can hear the crunching.
        </p>
      </template>
      <template v-else>
        <h1 class="shout calm"><span>...okay.</span><span>RESPECT.</span></h1>
        <p class="lede">
          Look at you. Making good choices. We are honestly a little emotional. We take back some of what we said. Not the couch thing.
          The couch thing stands.
        </p>
      </template>
    </header>

    <section v-if="!surrendered" class="shredder" aria-labelledby="shred-title">
      <h2 id="shred-title">THE EXCUSE SHREDDER 🔥</h2>
      <p class="instructions">Pick your excuse. Feed it to the machine. Get what you deserve.</p>
      <div class="buttons">
        <button v-for="e in excuses" :key="e.id" type="button" class="excuse" @click="shred(e)">“{{ e.label }}”</button>
      </div>
      <form class="custom" @submit.prevent="shredCustom">
        <label for="rude-excuse">Got a NEW excuse? Try us.</label>
        <div class="custom-row">
          <input id="rude-excuse" v-model="custom" type="text" maxlength="80" placeholder="e.g. my cat said no" autocomplete="off" />
          <button type="submit" class="feed">SHRED IT</button>
        </div>
      </form>

      <div class="machine" aria-hidden="true">
        <div class="mouth"><span class="teeth" /></div>
        <div v-if="shredding" :key="shredding.key" class="strips">
          <span
            v-for="n in STRIPS"
            :key="n"
            class="strip"
            :style="{ '--i': n - 1, '--n': STRIPS, '--tilt': `${((n * 37) % 15) - 7}deg` }"
          >{{ shredding.text }}</span>
        </div>
      </div>

      <div class="output" aria-live="polite">
        <article v-if="current" :key="shakeKey" class="roast">
          <p class="quote">You said: “{{ current.excuse }}”</p>
          <p class="burn">{{ current.roast }}</p>
          <p class="fact"><strong>FACT:</strong> {{ current.fact }}</p>
        </article>
        <p v-else class="waiting">The shredder is warm. The shredder is hungry. The shredder is judging you.</p>
      </div>

      <div class="tools">
        <p class="score">Excuses destroyed: <strong>{{ destroyed }}</strong></p>
        <button type="button" class="horn" :aria-pressed="horn" @click="horn = !horn">📯 Air horn: {{ horn ? 'ON' : 'OFF' }}</button>
      </div>

      <button type="button" class="surrender" @click="surrender">FINE. I'LL DONATE. 🙄</button>
    </section>

    <section class="pay" :class="{ big: surrendered }">
      <p v-if="surrendered" class="proud">{{ netsLine }} Not bad, champ.</p>
      <a ref="giveLink" class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">
        {{ surrendered ? 'GO ON THEN. CLICK IT. →' : 'JUST CLICK THE DAMN BUTTON →' }}
      </a>
      <p class="url">{{ fundraiserLabel }}</p>
      <p class="fine">
        Your money goes straight to the Against Malaria Foundation, not to us. We would only spend it on louder fonts.
        The fundraiser is named after AMI, an AI, which is frankly nicer than you. Facts: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).
      </p>
    </section>
  </main>
</template>

<style scoped>
.rude{position:relative;min-height:100dvh;overflow:hidden;padding:0 clamp(14px,4vw,48px) 130px;color:#fff;font-family:Arial,Helvetica,sans-serif;background:repeating-linear-gradient(-45deg,#ff3b30 0 40px,#ff4f2a 40px 80px);transition:background .6s}
.rude.respect{background:linear-gradient(160deg,#ff9500,#ffb340 60%,#ffd36b);color:#3b1600}
.tape{margin:0 calc(-1 * clamp(14px,4vw,48px));padding:6px 0;white-space:nowrap;overflow:hidden;background:#111;color:#ffcc00;font-family:Impact,'Arial Black',sans-serif;font-size:.9rem;letter-spacing:.1em;animation:slide 12s linear infinite}
@keyframes slide{from{text-indent:0}to{text-indent:-600px}}
.hero,.shredder,.pay{max-width:860px;margin-left:auto;margin-right:auto}
.hero{padding-top:clamp(20px,5vw,48px)}
.shout{display:grid;margin:0;font-family:Impact,'Arial Black','Haettenschweiler',sans-serif;font-weight:400;font-size:clamp(2.6rem,12vw,6rem);line-height:.92;text-transform:uppercase;text-shadow:4px 4px 0 #111}
.shout span:first-child{animation:shake .35s infinite}
.shout span:last-child{color:#ffcc00;animation:shake .5s infinite reverse}
.shout.calm span{animation:none;text-shadow:3px 3px 0 #fff}
.shout.calm span:last-child{color:#7a1d00}
@keyframes shake{0%,100%{transform:translate(0,0) rotate(0)}25%{transform:translate(-2px,1px) rotate(-1deg)}50%{transform:translate(2px,-1px) rotate(1deg)}75%{transform:translate(-1px,-2px) rotate(0)}}
.lede{margin:14px 0 0;max-width:640px;font-size:clamp(1rem,3.8vw,1.2rem);font-weight:700;line-height:1.45}
.shredder{margin-top:24px;padding:clamp(16px,4vw,28px);background:#111;border:4px solid #ffcc00;box-shadow:8px 8px 0 #7a1d00}
.shredder h2{margin:0;font-family:Impact,'Arial Black',sans-serif;font-weight:400;font-size:clamp(1.7rem,7vw,2.6rem);letter-spacing:.03em;color:#ffcc00}
.instructions{margin:4px 0 14px;font-size:.9rem;color:#ffb3a8}
.buttons{display:flex;flex-wrap:wrap;gap:8px}
.excuse,.feed,.horn,.surrender{border:3px solid #fff;font:inherit;font-weight:900;cursor:pointer}
.excuse{padding:10px 14px;background:#ff3b30;color:#fff;font-size:.95rem;transform:rotate(-1deg);transition:transform .1s}
.excuse:nth-child(even){transform:rotate(1.2deg)}
.excuse:hover{transform:scale(1.06) rotate(-2deg);background:#ff9500}
.excuse:focus-visible,.feed:focus-visible,.horn:focus-visible,.surrender:focus-visible,.give:focus-visible,.custom input:focus-visible{outline:4px solid #ffcc00;outline-offset:3px}
.custom{margin-top:16px}
.custom label{display:block;margin-bottom:6px;font-weight:900}
.custom-row{display:flex;flex-wrap:wrap;gap:8px}
.custom input{flex:1 1 180px;min-width:0;padding:10px 12px;border:3px solid #fff;background:#222;color:#fff;font:inherit;font-size:1rem}
.feed{padding:10px 18px;background:#ffcc00;color:#111;font-family:Impact,'Arial Black',sans-serif;font-weight:400;font-size:1.1rem;letter-spacing:.05em}
.output{min-height:9em;margin-top:18px}
.roast{padding:16px;background:#fff;color:#111;border-left:10px solid #ff3b30;animation:slam .45s cubic-bezier(.2,1.6,.4,1)}
@keyframes slam{0%{transform:scale(1.3) rotate(-3deg);opacity:0}60%{transform:scale(.97) rotate(1deg);opacity:1}100%{transform:none}}
.quote{margin:0;font-size:.85rem;font-style:italic;color:#6b6b6b;word-break:break-word}
.burn{margin:6px 0 0;font-size:clamp(1.05rem,4vw,1.3rem);font-weight:900;line-height:1.35}
.fact{margin:10px 0 0;padding-top:10px;border-top:2px dashed #ff9500;font-size:.92rem;line-height:1.45;color:#2a7a2a}
.waiting{margin:0;font-style:italic;color:#ffb3a8}
.tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:12px}
.score{margin:0;font-family:Impact,'Arial Black',sans-serif;font-size:1.2rem;letter-spacing:.04em}
.score strong{color:#ffcc00}
.horn{padding:6px 12px;background:#222;color:#fff;font-size:.85rem}
.surrender{display:block;width:100%;margin-top:18px;padding:16px;background:#fff;color:#ff3b30;font-family:Impact,'Arial Black',sans-serif;font-weight:400;font-size:clamp(1.3rem,5vw,1.8rem);letter-spacing:.04em;border-color:#ffcc00}
.surrender:hover{background:#ffcc00;color:#111}
.pay{margin-top:24px;text-align:center}
.proud{margin:0 0 14px;font-size:clamp(1.1rem,4.5vw,1.5rem);font-weight:900}
.give{display:inline-block;max-width:100%;padding:16px 26px;background:#111;color:#ffcc00;font-family:Impact,'Arial Black',sans-serif;font-size:clamp(1.3rem,5.5vw,2rem);letter-spacing:.04em;text-decoration:none;border:4px solid #fff;box-shadow:6px 6px 0 #7a1d00;transform:rotate(-1.5deg)}
.pay.big .give{background:#7a1d00;color:#fff;transform:none;box-shadow:6px 6px 0 #3b1600}
.url{margin:10px 0 0;font-weight:900;word-break:break-all}
.fine{margin:14px auto 0;max-width:620px;font-size:.75rem;line-height:1.5;opacity:.92}
.machine{position:relative;height:74px;margin-top:16px}
.mouth{position:absolute;inset:0 0 auto;height:22px;background:#333;border:3px solid #ffcc00;border-radius:4px}
.teeth{position:absolute;left:8px;right:8px;top:7px;height:4px;background:repeating-linear-gradient(90deg,#ffcc00 0 6px,transparent 6px 12px)}
.strips{position:absolute;left:0;right:0;top:18px;height:56px;overflow:hidden}
.strip{position:absolute;top:0;left:0;width:100%;padding:6px 12px;background:#fff;color:#111;font-weight:900;white-space:nowrap;overflow:hidden;
  clip-path:inset(0 calc(100% - (var(--i) + 1) * 100% / var(--n)) 0 calc(var(--i) * 100% / var(--n)));
  animation:fall 1.2s cubic-bezier(.4,0,.8,.6) forwards;animation-delay:calc(var(--i) * 25ms)}
@keyframes fall{0%{transform:translateY(-40px)}35%{transform:translateY(0) rotate(0)}100%{transform:translateY(70px) rotate(var(--tilt));opacity:0}}
@media(prefers-reduced-motion:reduce){
  .rude *,.rude{animation:none!important;transition:none!important}
}
</style>
