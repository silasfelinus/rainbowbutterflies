<script setup lang="ts">
import { computed } from 'vue'
import { pageStyleRender, type PublicPageStyle } from '~~/utils/pageStyleContract'

// Wraps a personal page in the owner's chosen look. The look arrives as a
// validated theme and is re-checked here; anything else renders Rainbow's
// default look. Only CSS custom properties and fixed class names are set.
const props = defineProps<{ pageStyle: PublicPageStyle | null; showPending?: boolean }>()

const render = computed(() => (props.pageStyle ? pageStyleRender(props.pageStyle.theme) : null))
const tagline = computed(() => props.pageStyle?.theme.tagline ?? null)
const mood = computed(() => props.pageStyle?.theme.mood ?? null)
</script>

<template>
  <div
    class="themed-page"
    :class="render ? ['is-themed', `card-${render.card}`, `effect-${render.effect}`] : []"
    :style="render?.vars"
  >
    <div v-if="render" class="banner" :class="{ empty: !pageStyle?.bannerUrl }">
      <img v-if="pageStyle?.bannerUrl" :src="pageStyle.bannerUrl" alt="" loading="lazy" />
      <span v-else-if="showPending && pageStyle?.bannerPending" class="pending">New banner art is being painted</span>
      <div class="banner-copy">
        <span v-if="mood" class="mood">{{ mood }}</span>
        <p v-if="tagline" class="tagline">{{ tagline }}</p>
      </div>
    </div>
    <slot />
  </div>
</template>

<style scoped>
.themed-page.is-themed{min-height:100%;background:var(--page-bg-image);color:var(--page-text);font-family:var(--page-font)}
.banner{position:relative;max-width:1000px;height:clamp(150px,26vw,260px);margin:0 auto 18px;overflow:hidden;border:1px solid var(--page-border);border-radius:var(--page-radius);background:linear-gradient(135deg,var(--page-accent-soft),var(--page-surface))}
.banner img{width:100%;height:100%;object-fit:cover;display:block}
.banner.empty{height:clamp(110px,18vw,170px)}
.pending{position:absolute;top:14px;left:16px;padding:5px 10px;border-radius:999px;background:var(--page-surface-glass);color:var(--page-muted);font-size:.7rem;font-weight:800}
.banner-copy{position:absolute;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;padding:16px 18px;background:linear-gradient(transparent,var(--page-surface-glass) 70%)}
.mood{padding:4px 10px;border-radius:999px;background:var(--page-accent);color:var(--page-accent-text);font-size:.62rem;font-weight:950;letter-spacing:.08em;text-transform:uppercase}
.tagline{margin:0;font-family:var(--page-heading-font);font-size:clamp(1rem,2.6vw,1.45rem);font-weight:800;color:var(--page-text)}
.is-themed :deep(h1),.is-themed :deep(h2),.is-themed :deep(h3){font-family:var(--page-heading-font);color:var(--page-text)}
.is-themed :deep(.themed-card){background:var(--page-surface);color:var(--page-text);border-color:var(--page-border);border-radius:var(--page-radius)}
.is-themed :deep(.themed-muted){color:var(--page-muted)}
.is-themed :deep(.themed-accent){color:var(--page-accent)}
.is-themed :deep(.themed-chip){background:var(--page-accent-soft);color:var(--page-text)}
.is-themed :deep(.themed-button){background:var(--page-accent);color:var(--page-accent-text);border-radius:var(--page-radius)}
.card-glass :deep(.themed-card){background:var(--page-surface-glass);backdrop-filter:blur(10px)}
.card-flat :deep(.themed-card){box-shadow:none;border-color:transparent}
.card-outlined :deep(.themed-card){box-shadow:none;border-width:2px}
.card-shadow :deep(.themed-card){box-shadow:0 20px 50px rgba(0,0,0,.14)}
.card-neon :deep(.themed-card){border-color:var(--page-accent);box-shadow:0 0 0 1px var(--page-accent),0 0 22px var(--page-accent-soft)}
.effect-glow :deep(h1),.effect-glow .tagline{text-shadow:0 0 18px var(--page-accent)}
.effect-shimmer .banner::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,var(--page-accent-soft) 50%,transparent 70%);background-size:220% 100%;animation:shimmer 6s linear infinite;pointer-events:none}
@keyframes shimmer{from{background-position:120% 0}to{background-position:-120% 0}}
@media (prefers-reduced-motion:reduce){.effect-shimmer .banner::after{animation:none}}
</style>
