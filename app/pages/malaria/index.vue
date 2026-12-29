<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { SecretVibeTile } from '~~/utils/secretVibeSpec'
import { malariaFacts, malariaVibePath, malariaVibes, randomMalariaVibe } from '~/data/malariaVibes'

const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string
const siteUrl = (config.public.siteUrl as string).replace(/\/$/, '')
const pickerUrl = `${siteUrl}/malaria`
const sharing = ref(false)
const ideaBox = ref<{ tryPhrase: (phrase: string) => void } | null>(null)
const openedSpots = ref<string[]>([])
function openSpot(spot: string) {
  if (!openedSpots.value.includes(spot)) openedSpots.value.push(spot)
}
function tryClue(phrase: string) {
  ideaBox.value?.tryPhrase(phrase)
}

// Hidden vibes visitors have found. Loaded in the browser so the picker never
// waits on it; if Kind Robots is away the shelf just stays empty.
const found = ref<SecretVibeTile[]>([])
onMounted(async () => {
  try {
    const response = await $fetch<{ success: boolean; data: { tiles: SecretVibeTile[] } | null }>('/api/mission/secret-vibes')
    if (response.success && response.data) found.value = response.data.tiles
  } catch {}
})
function addFound(tile: SecretVibeTile) {
  if (!found.value.some((item) => item.slug === tile.slug)) found.value = [...found.value, tile]
}

function surprise() {
  void navigateTo(malariaVibePath(randomMalariaVibe().slug))
}

useSeoMeta({
  title: 'Against Malaria: pick your vibe',
  description: `One cause, ${malariaVibes.length} wildly different pitches. Pick a vibe, then help buy bed nets for about US$2 each.`,
  ogTitle: 'Against Malaria: pick your vibe 🦋',
  ogDescription: `Classic, kawaii, British punk, carrier pigeon… ${malariaVibes.length} ways to meet the same good cause.`,
  ogUrl: pickerUrl,
  ogType: 'website',
  twitterCard: 'summary',
})
</script>

<template>
  <main id="main-content" class="picker">
    <header class="picker-hero">
      <p class="eyebrow">🦋 Against Malaria · {{ malariaVibes.length }} vibes</p>
      <h1>Pick your vibe.</h1>
      <p class="lede">
        Same cause every time: bed nets that stop malaria, about {{ malariaFacts.netCostLabel }} each.
        How we tell you about it is entirely up to you.
      </p>
      <div class="hero-actions">
        <button type="button" class="surprise" @click="surprise">🎲 Surprise me</button>
        <button type="button" class="share" @click="sharing = true">📣 Share the picker</button>
        <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Skip the show, just donate ↗</a>
      </div>
      <MalariaClueSpot spot="sticky-note" @opened="openSpot" @try="tryClue" />
      <p id="clue-hunt" class="clue-progress" aria-live="polite">{{ openedSpots.length }} of 4 clue spots opened</p>
    </header>

    <nav class="vibe-grid" aria-label="Vibes">
      <a
        v-for="(vibe, index) in malariaVibes"
        :key="vibe.slug"
        class="vibe-tile"
        :href="malariaVibePath(vibe.slug)"
        :style="{ '--from': vibe.from, '--to': vibe.to, '--ink': vibe.ink, '--i': index }"
      >
        <span class="tile-emoji" aria-hidden="true">{{ vibe.emoji }}</span>
        <strong>{{ vibe.name }}</strong>
        <small>{{ vibe.tagline }}</small>
      </a>
    </nav>

    <MalariaClueSpot spot="wing" @opened="openSpot" @try="tryClue" />
    <MalariaSecretShelf :tiles="found" />
    <MalariaClueSpot spot="lantern" @opened="openSpot" @try="tryClue" />

    <MalariaIdeaBox ref="ideaBox" @found="addFound" />
    <MalariaClueSpot spot="envelope" @opened="openSpot" @try="tryClue" />

    <p class="footnote">
      Every vibe links to the same place: the {{ malariaFacts.fundraiserName }} fundraiser at the Against Malaria Foundation.
      Rainbow Butterflies never touches the money, and AMI is an AI.
    </p>

    <MalariaShareSheet v-if="sharing" :url="pickerUrl" text="Against Malaria, but you pick the vibe 🦋" title="Against Malaria: pick your vibe" @close="sharing = false" />
  </main>
</template>

<style scoped>
.picker{width:min(1180px,calc(100% - 32px));margin:0 auto;padding:clamp(16px,3vh,34px) 0 40px}
.picker-hero{padding:clamp(20px,3.5vw,36px);border-radius:28px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);box-shadow:0 6px 0 var(--edge)}
.eyebrow{margin:0 0 8px;font-size:.8rem;font-weight:850;opacity:.85}
h1{margin:0;font-size:clamp(1.9rem,4.4vw,2.8rem);line-height:.92;letter-spacing:-.04em}
.lede{max-width:640px;margin:14px 0 0;font-size:1rem;line-height:1.55;opacity:.92}
.hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.surprise,.share,.give{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border:0;border-radius:999px;font:inherit;font-size:.9rem;font-weight:900;text-decoration:none;cursor:pointer}
.surprise{background:var(--ink);color:#fff}
.share{background:#fff;color:var(--ink)}
.give{background:transparent;color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.vibe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-top:18px}
.vibe-tile{position:relative;display:flex;flex-direction:column;gap:6px;min-height:150px;padding:16px;border-radius:22px;background:linear-gradient(145deg,var(--from),var(--to));color:var(--ink);text-decoration:none;box-shadow:0 10px 24px rgba(150, 50, 90, 0.14);transition:transform .18s ease,box-shadow .18s ease;animation:tile-in .45s calc(var(--i) * 25ms) both}
.vibe-tile:hover,.vibe-tile:focus-visible{transform:translateY(-4px) rotate(-1deg) scale(1.02);box-shadow:0 16px 32px rgba(150, 50, 90, 0.22)}
.tile-emoji{font-size:2.2rem;line-height:1;transition:transform .2s}
.vibe-tile:hover .tile-emoji{transform:scale(1.25) rotate(8deg)}
.vibe-tile strong{font-size:1.05rem;font-weight:900}
.vibe-tile small{font-size:.82rem;line-height:1.4;opacity:.9}
.clue-progress{scroll-margin-top:80px;margin:10px 0 0;font-size:.875rem;font-weight:750}
.footnote{margin:22px 0 0;color:var(--muted);font-size:.8rem;line-height:1.6;text-align:center}
@keyframes tile-in{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.vibe-tile{animation:none;transition:none}.vibe-tile:hover,.vibe-tile:focus-visible{transform:none}.vibe-tile:hover .tile-emoji{transform:none}}
@media(max-width:520px){.vibe-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.vibe-tile{min-height:132px;padding:13px}.tile-emoji{font-size:1.8rem}}
</style>
