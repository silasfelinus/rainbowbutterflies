<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Late night infomercial: every press of BUT WAIT adds a bonus, and every
// bonus is a true thing. The operator standing by is a link.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const { tone } = useTinySynth()

const bonuses = [
  `${facts.publicDonationsToNets} of public donations to the Against Malaria Foundation buy nets!`,
  `Each net shelters about ${facts.peoplePerNet} people. That is MORE THAN ONE PERSON!`,
  'Long-lasting! Built to keep working for YEARS!',
  'Works while you sleep! The mosquitoes that carry malaria bite mostly between dusk and dawn!',
  'Rainbow Butterflies NEVER touches your money! It goes straight to the Against Malaria Foundation!',
  `Tools like nets prevented an estimated ${facts.livesSavedByTools} deaths in ${facts.deathsYear}! (${facts.whoSource})`,
  `The AMI fundraiser has ALREADY funded ${facts.fundraiserNets} nets since ${facts.fundraiserSince}!`,
  'AMI, the fundraiser\'s namesake, is an AI! It cannot answer phones! So the link IS the operator!',
]
const fakePrices = ['$ONE BAZILLION', '$A KIDNEY', '$YOUR GOOD CAR', '$THE MOON']
const shouts = ['BUT WAIT!', 'THERE\'S MORE!', 'WE\'RE NOT DONE!', 'HOLD THE PHONE!', 'STOP THE PRESSES!', 'ARE YOU SITTING DOWN?', 'I CAN\'T BELIEVE IT!', 'ONE MORE!']

const shown = ref(0)
const qty = ref(5)
const withNet = ref(false)
const seconds = ref(59)
const resetNote = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const outOfMore = computed(() => shown.value >= bonuses.length)
const struck = computed(() => fakePrices.slice(0, Math.min(shown.value, fakePrices.length)))
const dollars = computed(() => qty.value * facts.netCostUsd)
const nets = computed(() => netsFor(dollars.value))
const people = computed(() => peopleFor(dollars.value))
const clock = computed(() => `0:${String(seconds.value).padStart(2, '0')}`)

function more() {
  if (outOfMore.value) return
  shown.value++
  const base = 440 + shown.value * 40
  tone(base, 0.12, 'square', 0.05)
  tone(base * 1.5, 0.18, 'square', 0.05, 0.1)
}
function step(d: number) { qty.value = Math.min(99, Math.max(1, qty.value + d)) }

onMounted(() => {
  timer = setInterval(() => {
    if (seconds.value <= 0) {
      seconds.value = 59
      resetNote.value = true
    } else {
      seconds.value--
      if (seconds.value < 50) resetNote.value = false
    }
  }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })
const sparkle = computed(() => !reducedMotion.value)
</script>

<template>
  <main id="main-content" class="infomercial">
    <div class="tv-lines" aria-hidden="true" />
    <p class="seen">★ AS SEEN ON YOUR SCREEN ★</p>
    <header class="hero">
      <h1>
        <span class="q">ARE YOU TIRED OF</span>
        <span class="big">MOSQUITOES?!</span>
      </h1>
      <p class="pitch">Introducing the amazing, the incredible, the <em>long-lasting insecticide-treated</em>…</p>
      <div class="product">
        <div class="star" aria-hidden="true"><span>NEW!*</span></div>
        <p class="name">BED NET™<small>*nets are not new. They are PROVEN.</small></p>
        <div class="tag" :class="{ spin: sparkle }"><span>ONLY</span><strong>${{ facts.netCostUsd }}</strong><span>a net!</span></div>
      </div>
    </header>

    <section class="demo" aria-labelledby="demo-title">
      <h2 id="demo-title">LIVE PRODUCT DEMONSTRATION</h2>
      <div class="split" :class="{ 'with-net': withNet }">
        <div class="side without">
          <p class="label">WITHOUT NET</p>
          <div class="bed"><span class="sleeper" aria-hidden="true">😟</span><span v-for="n in 5" :key="n" class="m" :class="`m${n}`" aria-hidden="true">🦟</span></div>
          <p class="cap">Ugh! Buzzing! All night!</p>
        </div>
        <div class="side with">
          <p class="label">WITH NET</p>
          <div class="bed"><span class="sleeper" aria-hidden="true">😴</span><span class="dome" aria-hidden="true" /><span v-for="n in 5" :key="n" class="m out" :class="`m${n}`" aria-hidden="true">🦟</span></div>
          <p class="cap">BOINK! Ahh. Sweet dreams!</p>
        </div>
      </div>
      <button type="button" class="toggle" :aria-pressed="withNet" @click="withNet = !withNet">{{ withNet ? 'SHOW ME LIFE WITHOUT IT (ugh)' : 'ADD THE NET!' }}</button>
      <p class="sr" aria-live="polite">{{ withNet ? 'Demo now shows the sleeper under a net, mosquitoes bouncing off.' : 'Demo shows the sleeper without a net, mosquitoes buzzing around.' }}</p>
    </section>

    <section class="wait" aria-labelledby="wait-title">
      <h2 id="wait-title" class="visually-hidden">Bonuses</h2>
      <div class="price-board">
        <p v-for="p in struck" :key="p" class="fake"><s>{{ p }}</s></p>
        <p class="real">NOW ONLY <strong>{{ facts.netCostLabel }}</strong> A NET!</p>
      </div>
      <ol class="bonus-list" aria-live="polite">
        <li v-for="(b, i) in bonuses.slice(0, shown)" :key="i"><span class="burst">BONUS #{{ i + 1 }}</span>{{ b }}</li>
      </ol>
      <button type="button" class="more" :disabled="outOfMore" @click="more">
        {{ outOfMore ? 'THAT IS ALL THE MORE THERE IS. WE CHECKED.' : (shown === 0 ? 'BUT WAIT, THERE\'S MORE!' : shouts[shown % shouts.length]) }}
      </button>
    </section>

    <section class="order" aria-labelledby="order-title">
      <h2 id="order-title">ORDER FORM*</h2>
      <div class="qty" role="group" aria-label="Number of nets">
        <button type="button" aria-label="One fewer net" @click="step(-1)">−</button>
        <output aria-live="polite">{{ qty }} {{ qty === 1 ? 'NET' : 'NETS' }}</output>
        <button type="button" aria-label="One more net" @click="step(1)">+</button>
      </div>
      <p class="math">US${{ dollars }} = {{ nets }} nets = about {{ people }} {{ people === 1 ? 'person' : 'people' }} sleeping safer!</p>
      <div class="countdown" aria-live="off">
        <span>OFFER ENDS IN</span><strong>{{ clock }}</strong>
        <small v-if="resetNote">Great news! Management has extended the offer! (Malaria does not wait, though. Just saying.)</small>
      </div>
      <p class="ops">OPERATORS ARE STANDING BY!**</p>
      <a class="order-now" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">ORDER NOW ☎</a>
      <p class="url">VISIT: {{ fundraiserLabel }}</p>
      <p class="fine">*Your order is a donation through the {{ facts.fundraiserName }} fundraiser and goes directly to the Against Malaria Foundation. Rainbow Butterflies never handles the money. No nets are shipped to you; they go where they are needed. **The operator is a link. It is very patient. Malaria caused an estimated {{ facts.casesPerYear }} cases and {{ facts.deathsPerYear }} deaths in {{ facts.deathsYear }}, {{ facts.africaShare }} in Africa ({{ facts.whoSource }}). Prices per Against Malaria Foundation averages, {{ facts.asOf }}.</p>
    </section>
  </main>
</template>

<style scoped>
.infomercial{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(18px,4vw,40px) clamp(12px,4vw,40px) 130px;background:radial-gradient(circle at 50% 20%,#1f5bff,#0033cc 55%,#001a80);color:#fff;font-family:Impact,'Arial Black','Helvetica Neue',sans-serif;text-align:center}
.tv-lines{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 2px,transparent 2px 4px);pointer-events:none}
.seen{position:relative;margin:0 auto 10px;display:inline-block;padding:6px 14px;background:#ffdd00;color:#0033cc;font-size:clamp(.8rem,3vw,1.1rem);letter-spacing:.06em;transform:rotate(-2deg);box-shadow:4px 4px 0 #000}
.hero,.demo,.wait,.order{position:relative;max-width:900px;margin:0 auto}
h1{margin:6px 0;line-height:.95}
.q{display:block;font-size:clamp(1.3rem,5vw,2.2rem);color:#ffdd00;text-shadow:3px 3px 0 #000}
.big{display:block;font-size:clamp(2.6rem,12vw,6rem);color:#fff;text-shadow:4px 4px 0 #ff2a2a,8px 8px 0 #000;letter-spacing:.02em}
.pitch{margin:10px auto;max-width:620px;font-family:'Arial Black',Arial,sans-serif;font-size:clamp(.95rem,3vw,1.2rem)}
.pitch em{color:#ffdd00;font-style:normal}
.product{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 22px;margin-top:10px}
.star{width:96px;height:96px;display:grid;place-items:center;background:#ff2a2a;clip-path:polygon(50% 0,61% 20%,83% 10%,80% 33%,100% 42%,84% 58%,95% 80%,71% 78%,61% 100%,50% 84%,39% 100%,29% 78%,5% 80%,16% 58%,0 42%,20% 33%,17% 10%,39% 20%);color:#ffdd00;font-size:1.2rem;transform:rotate(-12deg)}
.name{margin:0;font-size:clamp(2rem,9vw,3.6rem);color:#ffdd00;text-shadow:3px 3px 0 #000;display:grid}
.name small{font-family:Arial,sans-serif;font-size:.7rem;color:#fff;text-shadow:none;letter-spacing:.04em}
.tag{display:grid;padding:10px 18px;background:#fff;color:#0033cc;border:4px dashed #ff2a2a;border-radius:12px 40px 12px 12px;box-shadow:6px 6px 0 #000;line-height:1}
.tag strong{font-size:3rem;color:#ff2a2a}
.tag.spin{animation:spin 3.5s linear infinite}
h2{margin:0 0 10px;font-size:clamp(1.2rem,4.5vw,1.8rem);color:#ffdd00;text-shadow:2px 2px 0 #000;letter-spacing:.04em}
.demo{margin-top:34px;padding:16px;background:rgba(0,0,0,.25);border:4px solid #ffdd00}
.split{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.side{padding:10px 6px;background:#222;transition:filter .4s}
.label{margin:0;font-size:clamp(.85rem,3vw,1.1rem)}
.without{filter:grayscale(1) contrast(1.1)}
.with{filter:grayscale(1) brightness(.5)}
.split.with-net .without{filter:grayscale(1) brightness(.5)}
.split.with-net .with{filter:none;background:#1e7a3c}
.bed{position:relative;height:120px;margin:8px auto;max-width:200px;border-bottom:14px solid #b07a43;overflow:hidden}
.sleeper{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);font-size:2.4rem}
.dome{position:absolute;left:12%;right:12%;bottom:0;height:90%;border-radius:50% 50% 0 0;border:2px solid rgba(255,255,255,.85);background:repeating-linear-gradient(45deg,transparent 0 6px,rgba(255,255,255,.35) 6px 7px),repeating-linear-gradient(-45deg,transparent 0 6px,rgba(255,255,255,.35) 6px 7px)}
.m{position:absolute;font-size:1.2rem}
.m1{left:30%;top:40%}.m2{left:60%;top:30%}.m3{left:45%;top:60%}.m4{left:20%;top:20%}.m5{left:70%;top:55%}
.out.m1{left:2%;top:6%}.out.m2{left:82%;top:4%}.out.m3{left:88%;top:44%}.out.m4{left:-2%;top:40%}.out.m5{left:44%;top:-4%}
.without .m{animation:buzz .5s ease-in-out infinite alternate}
.without .m:nth-child(odd){animation-duration:.37s}
.cap{margin:0;font-family:'Comic Sans MS','Arial Black',sans-serif;font-size:.85rem;color:#ffdd00}
.toggle,.more{margin-top:14px;padding:14px 22px;max-width:100%;border:4px solid #000;background:#ffdd00;color:#0033cc;font:inherit;font-size:clamp(1rem,4vw,1.4rem);box-shadow:6px 6px 0 #000;cursor:pointer}
.more{background:#ff2a2a;color:#fff;text-shadow:2px 2px 0 #000;font-size:clamp(1.2rem,5vw,2rem)}
.more:disabled{background:#666;cursor:default;font-size:1rem}
.wait{margin-top:34px}
.price-board{display:grid;gap:2px;justify-items:center}
.fake{margin:0;font-size:clamp(1.1rem,4vw,1.6rem);color:#ccd8ff}
.fake s{text-decoration-color:#ff2a2a;text-decoration-thickness:5px}
.real{margin:4px 0 0;font-size:clamp(1.4rem,6vw,2.4rem);color:#ffdd00;text-shadow:3px 3px 0 #000}
.bonus-list{list-style:none;margin:14px auto 0;padding:0;display:grid;gap:8px;max-width:720px;text-align:left}
.bonus-list li{padding:10px 12px;background:#fff;color:#001a80;font-family:'Arial Black',Arial,sans-serif;font-size:clamp(.85rem,2.8vw,1rem);border-left:10px solid #ffdd00;box-shadow:4px 4px 0 #000;animation:slam .3s ease-out}
.burst{display:inline-block;margin-right:8px;padding:2px 8px;background:#ff2a2a;color:#fff;font-family:Impact,sans-serif;transform:rotate(-3deg)}
.order{margin-top:36px;padding:18px;background:#ffdd00;color:#001a80;border:6px solid #000;box-shadow:10px 10px 0 #ff2a2a}
.order h2{color:#ff2a2a}
.qty{display:flex;justify-content:center;align-items:center;gap:12px}
.qty button{width:48px;height:48px;border:4px solid #000;background:#0033cc;color:#fff;font:inherit;font-size:1.6rem;cursor:pointer}
.qty output{min-width:120px;font-size:1.6rem}
.math{margin:10px 0;font-family:'Arial Black',Arial,sans-serif}
.countdown{display:grid;justify-items:center;gap:2px;margin:10px auto;padding:8px;max-width:360px;background:#000;color:#ff2a2a}
.countdown strong{font-family:'Courier New',monospace;font-size:2.4rem}
.countdown span{color:#fff;font-size:.8rem;letter-spacing:.2em}
.countdown small{color:#ffdd00;font-family:Arial,sans-serif;font-size:.72rem}
.ops{margin:8px 0;font-size:1.2rem}
.order-now{display:inline-block;padding:16px 34px;max-width:100%;background:#ff2a2a;color:#fff;border:5px solid #000;font-size:clamp(1.8rem,8vw,3rem);text-decoration:none;text-shadow:3px 3px 0 #000;box-shadow:8px 8px 0 #0033cc}
.url{margin:10px 0 0;font-size:clamp(1rem,4vw,1.5rem);word-break:break-all;color:#0033cc}
.fine{margin:14px 0 0;font-family:Arial,sans-serif;font-size:.68rem;line-height:1.5;color:#333;text-align:left}
button:focus-visible,a:focus-visible{outline:4px solid #fff;outline-offset:3px}
.sr,.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes spin{0%{transform:perspective(400px) rotateY(0)}100%{transform:perspective(400px) rotateY(360deg)}}
@keyframes buzz{from{transform:translate(-6px,4px)}to{transform:translate(6px,-5px)}}
@keyframes slam{from{transform:scale(1.4);opacity:0}to{transform:none;opacity:1}}
@media(max-width:420px){.split{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.tag.spin,.without .m,.bonus-list li{animation:none}.side{transition:none}}
</style>
