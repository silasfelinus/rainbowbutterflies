<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { malariaStage } from '~~/utils/malariaProgressRules'
import type { SecretVibePage } from '~~/utils/secretVibeSpec'

// The stable link for an ordinary gallery pitch, without changing shelf unlocks.
const props = defineProps<{ slug: string }>()
const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string
const siteUrl = (config.public.siteUrl as string).replace(/\/$/, '')

const { data, error } = await useFetch<{ success: boolean; data: SecretVibePage }>(
  () => `/api/mission/secret-vibes/${encodeURIComponent(props.slug)}`,
  { key: `secret-vibe-${props.slug}` },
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
onMounted(() => { void $fetch('/api/mission/vibe-progress', { method: 'POST', body: { slug: props.slug } }).catch(() => undefined) })
const pitch = computed(() => `vault-${page.value.slug}`)
const shareUrl = computed(() => `${siteUrl}/malaria/${page.value.slug}`)
// Only regular stages have public versioned covers. A legacy earned-only page
// cannot accidentally advertise an asset or change its index/access policy.
const shareImage = computed(() => malariaStage(page.value.slug) > 0
  ? siteUrl + '/share/against-malaria/v1/' + page.value.slug + '.jpg'
  : undefined)
const shareImageAlt = computed(() => shareImage.value ? 'Rainbow Butterflies Against Malaria: ' + page.value.name + ' illustrated pitch cover' : undefined)
const shareText = computed(() => `I found a hidden Against Malaria vibe: ${page.value.name.toLowerCase()} ${page.value.emoji}`)
const sharing = ref(false)

useSeoMeta({
  title: () => `Against Malaria, the ${page.value.name} way`,
  robots: 'noindex, follow',
  description: () => `${page.value.tagline} One way to meet the Against Malaria fundraiser. Every net costs about US$2.`,
  ogTitle: () => `Against Malaria, but make it ${page.value.name.toLowerCase()} ${page.value.emoji}`,
  ogDescription: () => `${page.value.tagline} Open this pitch directly or explore the whole gallery.`,
  ogUrl: () => shareUrl.value,
  ogType: 'website',
  ogImage: () => shareImage.value,
  ogImageType: () => shareImage.value ? 'image/jpeg' : undefined,
  ogImageWidth: () => shareImage.value ? 1200 : undefined,
  ogImageHeight: () => shareImage.value ? 630 : undefined,
  ogImageAlt: () => shareImageAlt.value,
  twitterCard: () => shareImage.value ? 'summary_large_image' : 'summary',
  twitterImage: () => shareImage.value,
  twitterImageAlt: () => shareImageAlt.value,
})
useHead({ link: [{ rel: 'canonical', href: () => shareUrl.value }] })
</script>

<template>
  <div class="vibe-page" :data-vibe="pitch">
    <MalariaSecretVibe :page="page" />
    <MalariaVoteStrip :slug="pitch" :name="page.name" />
    <nav class="vibe-dock" aria-label="Vibe controls">
      <span class="dock-name">Vibe: {{ page.name }}</span>
      <a class="dock-btn" href="/malaria" title="Back to the pitch gallery"><span aria-hidden="true">🦋</span><span class="dock-label">All vibes</span></a>
      <button type="button" class="dock-btn" data-testid="malaria-share" @click="sharing = true"><span aria-hidden="true">📣</span><span class="dock-label">Share</span></button>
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
