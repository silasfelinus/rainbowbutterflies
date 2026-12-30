<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch, type Component } from 'vue'
import { findMalariaVibe, malariaVibePath, malariaVibes, nextMalariaVibe, randomMalariaVibe } from '~/data/malariaVibes'

// Each vibe is a full-screen experience, so no app navigation here: just a
// small floating bar to pick another vibe, share this one, or donate.
definePageMeta({ layout: 'bare', key: route => route.path })

const route = useRoute()
const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string
const siteUrl = (config.public.siteUrl as string).replace(/\/$/, '')

const slug = computed(() => String(route.params.vibe ?? ''))
const vibe = computed(() => findMalariaVibe(slug.value))

// Not a public vibe: it may be a hidden one that a visitor has found, which
// MalariaSecretPage loads (and 404s) on its own. Anything that could never be
// a vibe slug stops here.
if (!vibe.value && !/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(slug.value)) {
  throw createError({ statusCode: 404, statusMessage: 'That vibe is not on the menu (yet).', fatal: true })
}

const views: Record<string, () => Promise<Component>> = {
  classic: () => import('~/components/malaria/vibe-classic.vue'),
  sappy: () => import('~/components/malaria/vibe-sappy.vue'),
  sarcastic: () => import('~/components/malaria/vibe-sarcastic.vue'),
  rude: () => import('~/components/malaria/vibe-rude.vue'),
  heartstrings: () => import('~/components/malaria/vibe-heartstrings.vue'),
  kawaii: () => import('~/components/malaria/vibe-kawaii.vue'),
  punk: () => import('~/components/malaria/vibe-punk.vue'),
  cartoon: () => import('~/components/malaria/vibe-cartoon.vue'),
  minimalist: () => import('~/components/malaria/vibe-minimalist.vue'),
  backrooms: () => import('~/components/malaria/vibe-backrooms.vue'),
  terminal: () => import('~/components/malaria/vibe-terminal.vue'),
  pigeon: () => import('~/components/malaria/vibe-pigeon.vue'),
  telegraph: () => import('~/components/malaria/vibe-telegraph.vue'),
  maximalist: () => import('~/components/malaria/vibe-maximalist.vue'),
  cyberpunk: () => import('~/components/malaria/vibe-cyberpunk.vue'),
  artistic: () => import('~/components/malaria/vibe-artistic.vue'),
  documentary: () => import('~/components/malaria/vibe-documentary.vue'),
  infomercial: () => import('~/components/malaria/vibe-infomercial.vue'),
  sports: () => import('~/components/malaria/vibe-sports.vue'),
  noir: () => import('~/components/malaria/vibe-noir.vue'),
  medieval: () => import('~/components/malaria/vibe-medieval.vue'),
  corporate: () => import('~/components/malaria/vibe-corporate.vue'),
  zen: () => import('~/components/malaria/vibe-zen.vue'),
  'mission-control': () => import('~/components/malaria/vibe-mission-control.vue'),
  'quiz-show': () => import('~/components/malaria/vibe-quiz-show.vue'),
  ransom: () => import('~/components/malaria/vibe-ransom.vue'),
}

const view = computed(() => (vibe.value ? defineAsyncComponent(views[vibe.value.slug]!) : null))
const shareUrl = computed(() => `${siteUrl}${malariaVibePath(slug.value)}`)
const shareText = computed(() => `Against Malaria, but make it ${vibe.value?.name.toLowerCase()} ${vibe.value?.emoji}`)
const shareImage = computed(() => vibe.value ? `${siteUrl}/share/against-malaria/${vibe.value.slug}.jpg` : undefined)
const shareImageAlt = computed(() => `Rainbow Butterflies Against Malaria: ${vibe.value?.name} illustrated pitch cover`)
const next = computed(() => nextMalariaVibe(slug.value))

const sharing = ref(false)
onMounted(() => {
  if (vibe.value) void $fetch('/api/mission/vibe-progress', { method: 'POST', body: { slug: vibe.value.slug } }).catch(() => undefined)
})
watch(slug, () => (sharing.value = false))

function surprise() {
  void navigateTo(malariaVibePath(randomMalariaVibe(slug.value).slug))
}

if (vibe.value) useSeoMeta({
  title: () => `Against Malaria, the ${vibe.value?.name} way`,
  description: () => `${vibe.value?.tagline} One of ${malariaVibes.length} ways to meet the Against Malaria fundraiser. Every net costs about US$2.`,
  ogTitle: () => `Against Malaria, but make it ${vibe.value?.name.toLowerCase()} ${vibe.value?.emoji}`,
  ogDescription: () => `${vibe.value?.tagline} Pick a vibe, then help buy bed nets.`,
  ogUrl: () => shareUrl.value,
  ogType: 'website',
  ogImage: () => shareImage.value,
  ogImageType: 'image/jpeg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => shareImageAlt.value,
  twitterCard: 'summary_large_image',
  twitterImage: () => shareImage.value,
  twitterImageAlt: () => shareImageAlt.value,
})
if (vibe.value) useHead({ link: [{ rel: 'canonical', href: () => shareUrl.value }] })
</script>

<template>
  <div v-if="vibe" class="vibe-page" :data-vibe="vibe.slug">
    <component :is="view" />

    <MalariaVoteStrip :slug="vibe.slug" :name="vibe.name" />

    <nav class="vibe-dock" aria-label="Vibe controls">
      <span class="dock-name">Vibe: {{ vibe.name }}</span>
      <a class="dock-btn" href="/malaria" title="Pick another vibe"><span aria-hidden="true">🦋</span><span class="dock-label">All vibes</span></a>
      <a class="dock-btn" :href="`/malaria/${next.slug}`" :title="`Next: ${next.name}`"><span aria-hidden="true">⏭</span><span class="dock-label">Next</span></a>
      <button type="button" class="dock-btn" title="Surprise me" @click="surprise"><span aria-hidden="true">🎲</span><span class="dock-label">Random</span></button>
      <button type="button" class="dock-btn" data-testid="malaria-share" @click="sharing = true"><span aria-hidden="true">📣</span><span class="dock-label">Share</span></button>
      <a class="dock-btn dock-give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🛡️</span><span class="dock-label">Donate</span></a>
    </nav>

    <MalariaShareSheet v-if="sharing" :url="shareUrl" :text="shareText" :title="`Against Malaria, the ${vibe.name} way`" :pitch="vibe.slug" @close="sharing = false" />
  </div>
  <MalariaSecretPage v-else :slug="slug" />
</template>

<style scoped>
.vibe-page{position:relative;min-height:100vh;min-height:100dvh;overflow-x:hidden}
.vibe-dock{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));z-index:900;display:flex;align-items:center;gap:4px;max-width:calc(100% - 20px);padding:6px;border-radius:999px;background:rgba(18,14,38,.82);box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(8px);transform:translateX(-50%);font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
.dock-name{padding:0 10px 0 12px;color:rgba(255,255,255,.8);font-size:.72rem;font-weight:800;white-space:nowrap}
.dock-btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#fff;font:inherit;font-size:.8rem;font-weight:800;text-decoration:none;white-space:nowrap;cursor:pointer}
.dock-btn:hover,.dock-btn:focus-visible{background:rgba(255,255,255,.14)}
.dock-give{background:linear-gradient(135deg,#ff6b8b,#b763ad)}
@media(max-width:720px){.dock-name{display:none}.dock-label{font-size:.68rem}.dock-btn{flex-direction:column;gap:0;min-height:46px;padding:4px 9px;border-radius:18px;line-height:1.1}.vibe-dock{border-radius:24px}}
@media(max-width:360px){.dock-btn{padding:4px 6px}}
</style>
