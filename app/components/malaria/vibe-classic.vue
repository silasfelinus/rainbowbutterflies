<script setup lang="ts">
import { computed, ref, watch } from 'vue'

// Classic: the sensible pitch. Clear facts, one slider that turns dollars
// into nets and people, and a big button. The baseline every other vibe riffs on.
// The room of beds makes the slider visible: each net lands on a bed, with a
// small tuck-in pop (and a soft note, only if the visitor turns sound on).
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const { tone } = useTinySynth()

const dollars = ref(20)
const nets = computed(() => netsFor(dollars.value))
const people = computed(() => peopleFor(dollars.value))

const presets = [10, 20, 50, 100] as const
const BEDS = 40
const beds = computed(() => Array.from({ length: BEDS }, (_, i) => i < nets.value))
const extraNets = computed(() => Math.max(0, nets.value - BEDS))
const soundOn = ref(false)
const freshFrom = ref(BEDS)

watch(nets, (now, before) => {
  freshFrom.value = now > before ? before : BEDS
  if (!soundOn.value || now <= before) return
  const added = Math.min(now - before, 5)
  for (let i = 0; i < added; i++) tone(520 + i * 70, 0.09, 'sine', 0.05, reducedMotion.value ? 0 : i * 0.06)
})
</script>

<template>
  <main id="main-content" class="classic">
    <section class="hero">
      <p class="kicker">Against Malaria · Rainbow Butterflies</p>
      <h1>A bed net costs {{ facts.netCostLabel }}.<br /><span>It keeps malaria mosquitoes off sleeping kids.</span></h1>
      <p class="lede">
        Malaria caused an estimated {{ facts.casesPerYear }} cases and {{ facts.deathsPerYear }} deaths in {{ facts.deathsYear }},
        most of them young children, {{ facts.africaShare }} of deaths in Africa. Mosquitoes that carry it mostly bite at night,
        so a long-lasting insecticidal net over a bed is one of the cheapest, best-tested ways to protect a family.
      </p>
      <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Give through the AMI fundraiser ↗</a>
      <p class="url">{{ fundraiserLabel }}</p>
    </section>

    <section class="calc" aria-labelledby="calc-title">
      <h2 id="calc-title">What your gift does</h2>
      <label class="slider">
        <span>If I give <strong>US${{ dollars }}</strong></span>
        <input v-model.number="dollars" type="range" min="2" max="500" step="2" aria-label="Donation amount in US dollars" />
      </label>
      <div class="presets" role="group" aria-label="Quick amounts">
        <button v-for="p in presets" :key="p" type="button" class="chip" :aria-pressed="dollars === p" @click="dollars = p">US${{ p }}</button>
        <button type="button" class="chip quiet" :aria-pressed="soundOn" @click="soundOn = !soundOn">{{ soundOn ? 'Sound on' : 'Sound off' }}</button>
      </div>
      <div class="room" role="img" :aria-label="`${Math.min(nets, BEDS)} of ${BEDS} beds covered by a net${extraNets ? `, plus ${extraNets} more nets` : ''}`">
        <span v-for="(covered, i) in beds" :key="i" class="bed" :class="{ covered, fresh: covered && i >= freshFrom }" aria-hidden="true">
          <svg viewBox="0 0 40 30"><rect x="4" y="16" width="32" height="8" rx="2" class="frame" /><rect x="6" y="12" width="10" height="5" rx="2" class="pillow" /><path class="net" d="M4 24 Q4 4 20 2 Q36 4 36 24" /></svg>
        </span>
      </div>
      <p class="room-note">{{ extraNets ? `All ${BEDS} beds covered, and ${extraNets} more nets for the next room.` : `${Math.min(nets, BEDS)} of these ${BEDS} beds get a net.` }}</p>
      <div class="results" aria-live="polite">
        <div><strong>{{ nets }}</strong><span>{{ nets === 1 ? 'net' : 'nets' }}</span></div>
        <div><strong>≈ {{ people }}</strong><span>people sleeping safer</span></div>
      </div>
      <p class="note">Based on the Against Malaria Foundation's average of {{ facts.netCostLabel }} a net and about {{ facts.peoplePerNet }} people under each net.</p>
    </section>

    <section class="why">
      <article>
        <span>{{ facts.publicDonationsToNets }}</span>
        <p>of public donations to the Against Malaria Foundation buy nets.</p>
      </article>
      <article>
        <span>{{ facts.fundraiserNets }}</span>
        <p>nets funded by the AMI fundraiser so far ({{ facts.fundraiserRaised }} since {{ facts.fundraiserSince }}).</p>
      </article>
      <article>
        <span>{{ facts.livesSavedByTools }}</span>
        <p>deaths prevented in {{ facts.deathsYear }} by tools like nets, according to WHO.</p>
      </article>
    </section>

    <p class="fine">
      Donations go straight to the Against Malaria Foundation. Rainbow Butterflies never handles the money.
      AMI, the fundraiser's namesake, is an AI. Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).
    </p>
  </main>
</template>

<style scoped>
.classic{min-height:100dvh;padding:clamp(20px,5vw,64px) clamp(16px,5vw,64px) 110px;color:#3d4058;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:radial-gradient(circle at 8% 0,rgba(179,231,255,.62),transparent 30rem),radial-gradient(circle at 94% 3%,rgba(244,201,255,.58),transparent 30rem),#f8f7fc}
.hero,.calc,.why,.fine{max-width:980px;margin-left:auto;margin-right:auto}
.kicker{margin:0 0 10px;color:#765bb8;font-size:.72rem;font-weight:950;letter-spacing:.13em;text-transform:uppercase}
h1{margin:0;color:#363852;font-size:clamp(2.2rem,6vw,4.4rem);line-height:.98;letter-spacing:-.04em}
h1 span{background:linear-gradient(110deg,#5973c5,#9e62b4,#d07e91);-webkit-background-clip:text;background-clip:text;color:transparent}
.lede{max-width:720px;margin:20px 0 0;color:#6d7186;font-size:1.02rem;line-height:1.65}
.give{display:inline-flex;margin-top:22px;padding:14px 22px;border-radius:999px;background:linear-gradient(135deg,#7663c4,#b763ad);color:#fff;font-weight:900;text-decoration:none;box-shadow:0 12px 30px rgba(118,99,196,.35)}
.url{margin:8px 0 0;color:#8b86a6;font-size:.78rem}
.calc{margin-top:42px;padding:clamp(18px,4vw,30px);border:1px solid rgba(91,76,136,.13);border-radius:26px;background:rgba(255,255,255,.9);box-shadow:0 16px 45px rgba(70,57,108,.06)}
.calc h2{margin:0 0 14px;font-size:1.4rem;color:#363852}
.slider{display:grid;gap:10px;font-size:1.05rem}
.slider input{width:100%;accent-color:#8a62c0}
.presets{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.chip{min-height:40px;padding:0 14px;border:1px solid rgba(118,99,196,.35);border-radius:999px;background:#fff;color:#5a45a8;font:inherit;font-weight:800;cursor:pointer}
.chip[aria-pressed='true']{background:#7663c4;border-color:#7663c4;color:#fff}
.chip.quiet{margin-left:auto;font-weight:600;color:#7b7690}
.chip:focus-visible{outline:3px solid #b763ad;outline-offset:2px}
.room{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px;margin-top:16px;padding:12px;border-radius:18px;background:#f1edfa}
.bed svg{display:block;width:100%;height:auto}
.frame{fill:#c9b9a3}
.pillow{fill:#fff}
.net{fill:none;stroke:transparent;stroke-width:1.6;stroke-dasharray:2 2}
.bed.covered .net{fill:rgba(118,99,196,.14);stroke:#7663c4}
.bed.covered .frame{fill:#a88d6b}
.bed.fresh svg{animation:tuck .45s cubic-bezier(.2,1.6,.4,1) both}
@keyframes tuck{from{transform:translateY(-6px) scale(.85)}to{transform:none}}
.room-note{margin:8px 0 0;color:#7b7690;font-size:.82rem;font-weight:700}
.results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
.results div{display:grid;padding:16px;border-radius:18px;background:#f6f2fd}
.results strong{font-size:clamp(2rem,6vw,3rem);line-height:1;color:#5a45a8}
.results span{margin-top:4px;color:#7b7690;font-size:.85rem;font-weight:700}
.note{margin:12px 0 0;color:#8b86a6;font-size:.75rem;line-height:1.5}
.why{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:18px}
.why article{padding:18px;border-radius:20px;background:#fff;border:1px solid rgba(91,76,136,.12)}
.why span{color:#6b52b6;font-size:1.8rem;font-weight:950}
.why p{margin:6px 0 0;color:#787b8e;font-size:.85rem;line-height:1.5}
.fine{margin-top:22px;color:#9293a3;font-size:.72rem;line-height:1.6}
@media(max-width:720px){.why{grid-template-columns:1fr}.room{grid-template-columns:repeat(8,minmax(0,1fr))}.chip.quiet{margin-left:0}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style>
