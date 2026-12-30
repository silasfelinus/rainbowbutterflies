<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { malariaFacts, malariaVibePath, malariaVibes, randomMalariaVibe } from '~/data/malariaVibes'

const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string
const siteUrl = (config.public.siteUrl as string).replace(/\/$/, '')
const pickerUrl = `${siteUrl}/malaria`
const sharing = ref(false)
type Gallery = {
  signedIn: boolean
  completed: boolean
  stages: { unlocked: boolean; pitches: { slug: string; name: string; emoji: string; visited: boolean; accessible: boolean }[] }[]
}
const gallery = ref<Gallery | null>(null)
const error = ref(false)
let refresh = 0
async function loadProgress() {
  const ticket = ++refresh
  gallery.value = null
  error.value = false
  try {
    const result = await $fetch<Gallery>('/api/mission/vibe-progress')
    if (ticket === refresh) gallery.value = result
  } catch {
    if (ticket === refresh) error.value = true
  }
}
useEventListenerSafe()
function useEventListenerSafe() {
  onMounted(() => {
    void loadProgress()
    window.addEventListener('focus', loadProgress)
    window.addEventListener('pageshow', onShow)
  })
  onBeforeUnmount(() => {
    refresh++
    window.removeEventListener('focus', loadProgress)
    window.removeEventListener('pageshow', onShow)
  })
}
function onShow(event: PageTransitionEvent) {
  if (event.persisted) void loadProgress()
}
function visited(slug: string) {
  return Boolean(gallery.value?.stages[0]?.pitches.find(pitch => pitch.slug === slug)?.visited)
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
    </header>

    <section class="gallery-intro" aria-labelledby="heat-map">
      <h2 id="heat-map">Your pitch heat map</h2>
      <p>Visit every pitch in a stage to open the next. Visited pitches are marked with a tick.</p>
      <p v-if="gallery && !gallery.signedIn"><NuxtLink to="/login?returnTo=%2Fmalaria">Sign in to save your visits</NuxtLink> or explore Stage 1 without an account.</p>
      <p v-if="error" role="status">Saved progress is unavailable. <button type="button" @click="loadProgress">Try again</button></p>
      <p v-if="gallery?.completed" role="status">You visited every pitch in all three stages.</p>
      <MalariaClubPostIt v-if="gallery?.signedIn && gallery.completed" />
      <h3>Stage 1 <span v-if="gallery">{{ gallery.stages[0]?.pitches.filter(pitch => pitch.visited).length }} / {{ malariaVibes.length }} visited</span></h3>
    </section>
    <nav class="vibe-grid" aria-label="Stage 1 pitches">
      <a
        v-for="(vibe, index) in malariaVibes"
        :key="vibe.slug"
        class="vibe-tile"
        :href="malariaVibePath(vibe.slug)"
        :style="{ '--from': vibe.from, '--to': vibe.to, '--ink': vibe.ink, '--i': index }"
      >
        <span class="tile-emoji" aria-hidden="true">{{ vibe.emoji }}</span>
        <strong>{{ vibe.name }}</strong>
        <span v-if="visited(vibe.slug)" class="visited">✓ Visited</span>
        <small>{{ vibe.tagline }}</small>
      </a>
    </nav>

    <section v-for="(stage, index) in gallery?.stages.slice(1)" :key="index" class="later-stage" :aria-labelledby="`stage-${index + 2}`">
      <h3 :id="`stage-${index + 2}`">Stage {{ index + 2 }} <span>{{ stage.unlocked ? stage.pitches.filter(pitch => pitch.visited).length + ' / ' + stage.pitches.length + ' visited' : 'Locked' }}</span></h3>
      <p v-if="!stage.unlocked">Visit all pitches in Stage {{ index + 1 }} to unlock.</p>
      <ul class="heat-grid">
        <li v-for="pitch in stage.pitches" :key="pitch.slug">
          <a v-if="pitch.accessible" :href="malariaVibePath(pitch.slug)" :class="{ visited: pitch.visited }">
            <span aria-hidden="true">{{ pitch.emoji }}</span> {{ pitch.name }} <small v-if="pitch.visited">✓ Visited</small>
          </a>
          <span v-else class="heat-locked"><span aria-hidden="true">🔒</span> {{ pitch.name }} <small>Locked</small></span>
        </li>
      </ul>
    </section>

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
.gallery-intro,.later-stage{margin-top:26px}.gallery-intro h2{margin-bottom:6px}.later-stage h3 span,.gallery-intro h3 span{font-size:.8rem;font-weight:650;margin-left:6px}.heat-grid{padding:0;margin:8px 0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:7px}.heat-grid a,.heat-locked{display:block;min-height:44px;padding:9px;border:1px solid var(--line);border-radius:10px;color:var(--ink);background:var(--tint)}.heat-grid small{display:block}.heat-locked{background:#f5f3f7}.heat-grid a.visited,.visited{background:#d7f5e2;color:#164832;font-weight:800}.vibe-tile .visited{align-self:flex-start;border-radius:999px;padding:3px 8px;font-size:.8rem}.footnote{margin:22px 0 0;color:var(--muted);font-size:.8rem;line-height:1.6;text-align:center}
@keyframes tile-in{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.vibe-tile{animation:none;transition:none}.vibe-tile:hover,.vibe-tile:focus-visible{transform:none}.vibe-tile:hover .tile-emoji{transform:none}}
@media(max-width:520px){.vibe-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.vibe-tile{min-height:132px;padding:13px}.tile-emoji{font-size:1.8rem}}
</style>
