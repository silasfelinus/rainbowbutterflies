<script setup lang="ts">
import { computed, ref } from 'vue'
import { fillSecretTokens, type SecretFacts, type SecretVibePage } from '~~/utils/secretVibeSpec'

// One engine for every hidden pitch style. The style arrives as data from the
// server only after someone has found it, so nothing about unfound styles is
// in the browser bundle.
const props = defineProps<{ page: SecretVibePage }>()
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const { tone } = useTinySynth()

const secretFacts: SecretFacts = {
  netCostLabel: facts.netCostLabel,
  casesPerYear: facts.casesPerYear,
  deathsPerYear: facts.deathsPerYear,
  deathsYear: facts.deathsYear,
  africaShare: facts.africaShare,
  livesSavedByTools: facts.livesSavedByTools,
  whoSource: facts.whoSource,
  peoplePerNet: facts.peoplePerNet,
  fundraiserRaised: facts.fundraiserRaised,
  fundraiserNets: facts.fundraiserNets,
  fundraiserSince: facts.fundraiserSince,
  fundraiserName: facts.fundraiserName,
}
function fill(text: string, extra: Record<string, string | number> = {}) {
  return fillSecretTokens(text, secretFacts, extra)
}

const sound = ref(false)
const done = ref(false)
const scale = [262, 294, 330, 392, 440, 523, 587, 659]
function blip(step: number) {
  if (!sound.value) return
  tone(scale[step % scale.length]!, 0.12, 'triangle', 0.05)
}
function finish() {
  done.value = true
  if (sound.value) [523, 659, 784].forEach((hz, i) => tone(hz, 0.18, 'triangle', 0.05, i * 0.12))
}
function toggleSound() {
  sound.value = !sound.value
  if (sound.value) tone(440, 0.08, 'sine', 0.04)
}

const foundOn = computed(() => {
  const date = new Date(`${props.page.unlockedOn}T12:00:00Z`)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
})

const style = computed(() => ({
  '--sv-from': props.page.palette.from,
  '--sv-to': props.page.palette.to,
  '--sv-ink': props.page.palette.ink,
  '--sv-accent': props.page.palette.accent,
  '--sv-card': props.page.palette.card,
  '--sv-card-ink': props.page.palette.cardInk,
}))
</script>

<template>
  <main
    id="main-content"
    class="sv"
    :class="[`sv-font-${page.font}`, `sv-bg-${page.backdrop}`, { 'sv-still': reducedMotion }]"
    :style="style"
    :data-secret-vibe="page.slug"
  >
    <div class="sv-wrap">
      <p class="sv-found"><template v-if="foundOn">Hidden vibe, found by a visitor on {{ foundOn }}</template><template v-else>Discoverable pitch</template></p>
      <header class="sv-hero">
        <p class="sv-eyebrow">{{ fill(page.eyebrow) }}</p>
        <h1><span aria-hidden="true">{{ page.emoji }}</span> {{ fill(page.title) }}</h1>
        <p v-for="(line, index) in page.intro" :key="index" class="sv-intro">{{ fill(line) }}</p>
      </header>

      <section class="sv-play" aria-labelledby="sv-play-title">
        <div class="sv-play-head">
          <h2 id="sv-play-title">{{ fill(page.mechanic.prompt) }}</h2>
          <button type="button" class="sv-sound" :aria-pressed="sound" @click="toggleSound">{{ sound ? '🔊 Sound on' : '🔈 Sound off' }}</button>
        </div>
        <MalariaSecretCards v-if="page.mechanic.kind === 'cards'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
        <MalariaSecretChoices v-else-if="page.mechanic.kind === 'choices'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
        <MalariaSecretCatch v-else-if="page.mechanic.kind === 'catch'" :mechanic="page.mechanic" :fill="fill" :reduced-motion="reducedMotion" @blip="blip" @done="finish" />
        <MalariaSecretCharge v-else-if="page.mechanic.kind === 'charge'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
        <MalariaSecretSlider v-else-if="page.mechanic.kind === 'slider'" :mechanic="page.mechanic" :fill="fill" :nets-for="netsFor" :people-for="peopleFor" @blip="blip" @done="finish" />
        <MalariaSecretReveal v-else-if="page.mechanic.kind === 'reveal'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
        <MalariaSecretSequence v-else-if="page.mechanic.kind === 'sequence'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
        <MalariaSecretDial v-else-if="page.mechanic.kind === 'dial'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
        <MalariaSecretStamp v-else-if="page.mechanic.kind === 'stamp'" :mechanic="page.mechanic" :fill="fill" @blip="blip" @done="finish" />
      </section>

      <section class="sv-finale" :class="{ 'is-ready': done }" aria-live="polite">
        <h2>{{ fill(page.finale.title) }}</h2>
        <p v-for="(line, index) in page.finale.lines" :key="index">{{ fill(line) }}</p>
        <a class="sv-give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fill(page.finale.button) }}</a>
        <p class="sv-give-label">{{ fundraiserLabel }}</p>
      </section>

      <p class="sv-note">
        Every link goes to the {{ facts.fundraiserName }} fundraiser at the Against Malaria Foundation,
        which puts {{ facts.publicDonationsToNets }} of public donations into nets. Rainbow Butterflies never handles the money.
        AMI is an AI. Facts: {{ facts.whoSource }} and AMF, as of {{ facts.asOf }}.
      </p>
    </div>
  </main>
</template>

<style>
.sv{--sv-radius:22px;position:relative;min-height:100vh;min-height:100dvh;padding:clamp(18px,4vw,44px) 16px 120px;background:linear-gradient(160deg,var(--sv-from),var(--sv-to));color:var(--sv-ink);overflow-x:hidden}
.sv-wrap{position:relative;z-index:1;width:min(860px,100%);margin:0 auto;display:grid;gap:22px}
.sv-found{justify-self:start;margin:0;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.28);color:#fff;font:800 .75rem/1.3 system-ui,-apple-system,'Segoe UI',sans-serif}
.sv-eyebrow{margin:0 0 8px;font-size:.78rem;font-weight:800;letter-spacing:.12em;opacity:.85}
.sv h1{margin:0 0 14px;font-size:clamp(2.1rem,7vw,4rem);line-height:1;letter-spacing:-.02em}
.sv-intro{max-width:62ch;margin:0 0 10px;font-size:1.05rem;line-height:1.6}
.sv-play,.sv-finale{padding:clamp(16px,3vw,26px);border-radius:var(--sv-radius);background:var(--sv-card);color:var(--sv-card-ink);box-shadow:0 14px 34px rgba(0,0,0,.25)}
.sv-play-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
.sv h2{margin:0;font-size:1.2rem;line-height:1.3}
.sv-sound{min-height:40px;padding:0 14px;border:2px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:700 .8rem system-ui,sans-serif;cursor:pointer}
.sv-btn,.sv-chip{min-height:44px;padding:10px 16px;border:0;border-radius:14px;background:var(--sv-accent);color:#fff;font:inherit;font-weight:800;text-align:left;cursor:pointer;transition:transform .15s ease,opacity .15s}
.sv-btn:hover:not(:disabled),.sv-chip:hover{transform:translateY(-2px)}
.sv-btn:disabled{opacity:.45;cursor:default}
.sv-btn:focus-visible,.sv-chip:focus-visible,.sv-card:focus-visible,.sv-tile:focus-visible,.sv-target:focus-visible,.sv-stamp-spot:focus-visible,.sv-give:focus-visible,.sv-sound:focus-visible{outline:3px solid var(--sv-accent);outline-offset:3px}
.sv-quiet{background:transparent;color:inherit;border:2px solid currentColor}
.sv-chip{background:rgba(0,0,0,.12);color:inherit;font-size:.85rem}
.sv-chip[aria-pressed='true']{background:var(--sv-accent);color:#fff}
.sv-options{display:flex;flex-wrap:wrap;gap:10px}
.sv-meter,.sv-line{margin:12px 0 0;font-size:1rem;line-height:1.55;min-height:1.5em}
.sv-big{display:block;font-size:2.4rem;line-height:1}
.sv-cards,.sv-stamps{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
.sv-card,.sv-stamp-spot{position:relative;display:grid;gap:8px;align-content:start;min-height:170px;padding:16px;border:2px solid rgba(0,0,0,.12);border-radius:18px;background:rgba(255,255,255,.08);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:transform .25s ease,background .25s}
.sv-card.is-turned,.sv-stamp-spot.is-stamped{background:rgba(255,255,255,.16);border-color:var(--sv-accent)}
.sv-card.is-turned .sv-card-face{display:none}
.sv-card-back{display:grid;gap:8px;line-height:1.5}
.sv-card small,.sv-stamp-spot small{opacity:.7}
.sv-stamp-mark{position:absolute;top:10px;right:12px;font-size:2rem;transform:rotate(-14deg)}
.sv-stamp-line{line-height:1.5}
.sv-log{display:grid;gap:10px;margin:0 0 12px;padding:0;list-style:none}
.sv-log p{margin:0;line-height:1.5}
.sv-picked{opacity:.75;font-weight:700}
.sv-field{position:relative;height:min(52vh,360px);border-radius:18px;background:rgba(0,0,0,.14);overflow:hidden}
.sv-target{position:absolute;display:grid;place-items:center;width:52px;height:52px;margin:-26px 0 0 -26px;border:0;border-radius:50%;background:rgba(255,255,255,.18);font-size:1.8rem;cursor:pointer;animation:sv-drift 2.6s ease-in-out infinite alternate}
.sv-target.is-caught{animation:none;background:transparent;cursor:default}
.sv-field.is-still .sv-target{animation:none}
@keyframes sv-drift{from{transform:translate(-10px,-6px)}to{transform:translate(12px,8px)}}
.sv-huge{display:block;width:100%;min-height:72px;font-size:1.3rem;text-align:center}
.sv-bar{height:16px;margin-top:14px;border-radius:999px;background:rgba(0,0,0,.18);overflow:hidden}
.sv-bar span{display:block;height:100%;background:var(--sv-accent);transition:width .2s ease}
.sv-range{display:grid;gap:8px;font-weight:700}
.sv-range input{width:100%;accent-color:var(--sv-accent);min-height:44px}
.sv-lines{margin:12px 0 16px;padding-left:20px;line-height:1.6}
.sv-reveal-board{position:relative;border-radius:16px;overflow:hidden}
.sv-hidden-text{position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:16px;font-size:clamp(1rem,3.4vw,1.4rem);font-weight:900;line-height:1.35;text-align:center}
.sv-tiles{position:relative;display:grid;grid-template-columns:repeat(var(--cols),1fr)}
.sv-tile{aspect-ratio:1;min-height:44px;border:1px solid rgba(0,0,0,.1);background:var(--sv-accent);font-size:1.4rem;cursor:pointer;transition:opacity .3s}
.sv-tile.is-clear{opacity:0;cursor:default}
.sv-placed{display:flex;flex-wrap:wrap;gap:8px;min-height:44px;margin:0 0 12px;padding:0;list-style:none}
.sv-placed li{padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.14);font-weight:700}
.sv-dial-row{display:flex;align-items:center;justify-content:center;gap:18px;margin-bottom:14px}
.sv-knob{width:52px;padding:0;text-align:center}
.sv-dial-face{position:relative;width:110px;height:110px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.2),rgba(0,0,0,.25));border:4px solid var(--sv-accent)}
.sv-dial-face span{position:absolute;left:50%;top:8px;width:4px;height:44px;margin-left:-2px;border-radius:2px;background:var(--sv-accent);transform-origin:50% 47px;transform:rotate(var(--turn));transition:transform .35s ease}
.sv-finale{opacity:.85;transition:opacity .3s,transform .3s}
.sv-finale.is-ready{opacity:1;transform:scale(1.01)}
.sv-finale p{margin:10px 0 0;line-height:1.6}
.sv-give{display:inline-flex;align-items:center;min-height:50px;margin-top:16px;padding:0 22px;border-radius:999px;background:var(--sv-accent);color:#fff;font-weight:900;text-decoration:none}
.sv-give-label{font-size:.85rem;opacity:.8;word-break:break-all}
.sv-note{margin:0;font:600 .78rem/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;opacity:.85}
.sv-font-serif{font-family:Georgia,'Times New Roman',serif}
.sv-font-sans{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
.sv-font-mono{font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace}
.sv-font-rounded{font-family:ui-rounded,'Nunito','Trebuchet MS',system-ui,sans-serif}
.sv-font-display{font-family:Impact,'Arial Black',system-ui,sans-serif}
.sv-font-hand{font-family:'Comic Sans MS','Chalkboard SE','Segoe Print',cursive}
.sv-font-slab{font-family:Rockwell,'Roboto Slab','Courier New',serif}
.sv-font-condensed{font-family:'Arial Narrow','Roboto Condensed',system-ui,sans-serif;letter-spacing:.01em}
.sv-font-display .sv-btn,.sv-font-display .sv-intro,.sv-font-display p{font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
.sv::before{content:'';position:fixed;inset:0;pointer-events:none;opacity:.35}
.sv-bg-stars::before{background-image:radial-gradient(2px 2px at 20% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 70% 20%,#fff,transparent),radial-gradient(2px 2px at 40% 80%,#fff,transparent),radial-gradient(1px 1px at 85% 65%,#fff,transparent);background-size:240px 240px}
.sv-bg-stripes::before{background:repeating-linear-gradient(135deg,rgba(255,255,255,.12) 0 14px,transparent 14px 28px)}
.sv-bg-dots::before{background:radial-gradient(rgba(255,255,255,.35) 2px,transparent 2.5px) 0 0/22px 22px}
.sv-bg-grain::before{background:repeating-radial-gradient(circle at 30% 40%,rgba(0,0,0,.08) 0 1px,transparent 1px 3px);opacity:.6}
.sv-bg-grid::before{background:linear-gradient(rgba(255,255,255,.14) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,rgba(255,255,255,.14) 1px,transparent 1px) 0 0/40px 40px}
.sv-bg-waves::before{background:repeating-radial-gradient(circle at 50% 120%,rgba(255,255,255,.12) 0 10px,transparent 10px 30px)}
.sv-bg-checker::before{background:conic-gradient(rgba(255,255,255,.12) 25%,transparent 0 50%,rgba(255,255,255,.12) 0 75%,transparent 0) 0 0/48px 48px}
.sv-bg-scanlines::before{background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 2px,transparent 2px 5px)}
.sv-bg-sunburst::before{background:repeating-conic-gradient(from 0deg at 50% 0,rgba(255,255,255,.12) 0 6deg,transparent 6deg 12deg)}
.sv-bg-paper::before{background:repeating-linear-gradient(0deg,rgba(0,0,0,.05) 0 1px,transparent 1px 30px)}
.sv-bg-bubbles::before{background:radial-gradient(circle at 15% 80%,rgba(255,255,255,.25) 0 18px,transparent 19px),radial-gradient(circle at 75% 30%,rgba(255,255,255,.2) 0 28px,transparent 29px),radial-gradient(circle at 45% 55%,rgba(255,255,255,.15) 0 10px,transparent 11px);background-size:320px 320px}
@media (prefers-reduced-motion: reduce){.sv-target{animation:none}.sv-btn,.sv-chip,.sv-card,.sv-stamp-spot,.sv-tile,.sv-bar span,.sv-dial-face span,.sv-finale{transition:none}.sv-btn:hover:not(:disabled),.sv-chip:hover{transform:none}.sv-finale.is-ready{transform:none}}
@media (max-width:520px){.sv-cards,.sv-stamps{grid-template-columns:1fr 1fr}.sv-card,.sv-stamp-spot{min-height:150px;padding:12px}}
</style>
