<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretVibePage } from '~~/utils/secretVibeSpec'

// The page for a hidden vibe that someone has found. Loaded by slug from the
// server, which answers 404 for anything not found yet.
const props = defineProps<{ slug: string }>()
const route = useRoute()
const clue = typeof route.query.clue === 'string' ? route.query.clue : ''
const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string
const siteUrl = (config.public.siteUrl as string).replace(/\/$/, '')

const { data, error } = await useFetch<{ success: boolean; data: SecretVibePage & { fromClue?: boolean } }>(
  () => `/api/mission/secret-vibes/${encodeURIComponent(props.slug)}`,
  { key: `secret-vibe-${props.slug}-${clue}`, ...(clue ? { query: { clue } } : {}) },
)
if (error.value || !data.value?.data) {
  const status = error.value?.statusCode === 503 ? 503 : 404
  throw createError({
    statusCode: status,
    statusMessage: status === 503 ? 'That vibe is taking a nap. Try again soon.' : 'That vibe is not on the menu (yet).',
    fatal: true,
  })
}

const page = computed(() => data.value!.data)
const fromClue = computed(() => page.value.fromClue === true)
const pitch = computed(() => `vault-${page.value.slug}`)
const shareUrl = computed(() => `${siteUrl}/malaria/${page.value.slug}`)
const shareText = computed(() => `I found a hidden Against Malaria vibe: ${page.value.name.toLowerCase()} ${page.value.emoji}`)
const sharing = ref(false)

useSeoMeta({
  title: () => `Against Malaria, the ${page.value.name} way`,
  robots: () => fromClue.value ? 'noindex, follow' : undefined,
  description: () => `${page.value.tagline} A hidden vibe, found by a visitor. Every net costs about US$2.`,
  ogTitle: () => `Against Malaria, but make it ${page.value.name.toLowerCase()} ${page.value.emoji}`,
  ogDescription: () => `${page.value.tagline} A hidden vibe someone found. Can you find another?`,
  ogUrl: () => shareUrl.value,
  ogType: 'website',
  twitterCard: 'summary',
})
useHead({ link: [{ rel: 'canonical', href: () => shareUrl.value }] })
</script>

<template>
  <div class="vibe-page" :data-vibe="pitch">
    <MalariaSecretVibe :page="page" />
    <MalariaVoteStrip v-if="!fromClue" :slug="pitch" :name="page.name" />
    <nav class="vibe-dock" aria-label="Vibe controls">
      <span class="dock-name">Hidden vibe: {{ page.name }}</span>
      <a class="dock-btn" :href="fromClue ? '/malaria#clue-hunt' : '/malaria'" :title="fromClue ? 'Back to clue hunt' : 'Pick another vibe'"><span aria-hidden="true">🦋</span><span class="dock-label">{{ fromClue ? 'Clue hunt' : 'All vibes' }}</span></a>
      <button v-if="!fromClue" type="button" class="dock-btn" data-testid="malaria-share" @click="sharing = true"><span aria-hidden="true">📣</span><span class="dock-label">Share</span></button>
      <a class="dock-btn dock-give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🛡️</span><span class="dock-label">Donate</span></a>
    </nav>
    <MalariaShareSheet v-if="sharing" :url="shareUrl" :text="shareText" :title="`Against Malaria, the ${page.name} way`" :pitch="pitch" @close="sharing = false" />
  </div>
</template>

<style scoped>
.vibe-page{position:relative;min-height:100vh;min-height:100dvh;overflow-x:hidden}
.vibe-dock{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));z-index:900;display:flex;align-items:center;gap:4px;max-width:calc(100% - 20px);padding:6px;border-radius:999px;background:rgba(18,14,38,.82);box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(8px);transform:translateX(-50%);font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
.dock-name{padding:0 10px 0 12px;color:rgba(255,255,255,.8);font-size:.72rem;font-weight:800;white-space:nowrap}
.dock-btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#fff;font:inherit;font-size:.8rem;font-weight:800;text-decoration:none;white-space:nowrap;cursor:pointer}
.dock-btn:hover,.dock-btn:focus-visible{background:rgba(255,255,255,.14)}
.dock-give{background:linear-gradient(135deg,#ff6b8b,#b763ad)}
@media(max-width:720px){.dock-name{display:none}.dock-label{font-size:.68rem}.dock-btn{flex-direction:column;gap:0;min-height:46px;padding:4px 9px;border-radius:18px;line-height:1.1}.vibe-dock{border-radius:24px}}
</style>
