<script setup lang="ts">
import { computed, useId } from 'vue'
import {
  pageAssetUrls,
  pageStyleRender,
  scopedPageCss,
  type PublicPageStyle,
} from '~~/utils/pageStyleContract'

// Wraps a personal page in the design a Conductor agent made for its owner.
// The design is re-checked here. Palette and fonts become CSS custom
// properties; the agent's own stylesheet is rebuilt with every selector inside
// this wrapper's unique class, and the wrapper contains its own paint, so
// nothing the stylesheet does can reach past this one page. Vector art is only
// ever used as an image. Anything that fails a check renders Rainbow's default.
const props = defineProps<{ pageStyle: PublicPageStyle | null; showPending?: boolean }>()

const scopeClass = `rbp-page-${String(useId()).toLowerCase().replace(/[^a-z0-9-]/g, '-')}`
const render = computed(() => (props.pageStyle ? pageStyleRender(props.pageStyle.theme) : null))
const urls = computed(() => (props.pageStyle && render.value ? pageAssetUrls(props.pageStyle) : {}))
const css = computed(() => (render.value ? scopedPageCss(props.pageStyle, `.${scopeClass}`) : ''))
const tagline = computed(() => props.pageStyle?.theme.tagline ?? null)
const mood = computed(() => props.pageStyle?.theme.mood ?? null)
const bannerUrl = computed(() => urls.value.banner ?? null)
const bannerPending = computed(() => Boolean(props.pageStyle?.assetFiles.banner?.pending))
const sections = computed(() => (render.value ? (props.pageStyle?.theme.sections ?? []) : []))
const anyPending = computed(() =>
  Object.values(props.pageStyle?.assetFiles ?? {}).some((file) => file.pending),
)
</script>

<template>
  <div
    class="themed-page"
    :class="render ? ['is-themed', scopeClass, `card-${render.card}`, `effect-${render.effect}`] : []"
    :style="render?.vars"
  >
    <!-- The agent stylesheet, rebuilt inside this wrapper and holding no "<"; see scopedPageCss. -->
    <component :is="'style'" v-if="css" v-html="css" />
    <div v-if="render" class="banner kp-hero" :class="{ empty: !bannerUrl }">
      <img v-if="bannerUrl" :src="bannerUrl" alt="" loading="lazy" />
      <span v-else-if="showPending && bannerPending" class="pending">New banner art is being painted</span>
      <div class="banner-copy">
        <span v-if="mood" class="mood kp-mood">{{ mood }}</span>
        <p v-if="tagline" class="tagline kp-tagline">{{ tagline }}</p>
      </div>
    </div>
    <p v-if="render && showPending && anyPending && !bannerPending" class="pending-line">New art for this page is being painted</p>
    <slot />
    <div v-if="sections.length" class="kp-sections">
      <section v-for="section in sections" :key="section.key" class="kp-section themed-card" :class="`kp-section-${section.key}`">
        <img v-if="section.asset && urls[section.asset]" class="kp-section-art" :src="urls[section.asset] ?? undefined" alt="" loading="lazy" />
        <h2 v-if="section.heading" class="kp-section-heading">{{ section.heading }}</h2>
        <p v-if="section.text" class="kp-section-text">{{ section.text }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.themed-page.is-themed{position:relative;isolation:isolate;contain:paint;min-height:100%;background:var(--page-bg-image);color:var(--page-text);font-family:var(--page-font)}
.pending-line{max-width:1000px;margin:0 auto 12px;color:var(--page-muted);font-size:.72rem;font-weight:800}
.kp-sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px;max-width:1000px;margin:0 auto 18px}
.kp-section{padding:18px;border:1px solid var(--page-border);border-radius:var(--page-radius);background:var(--page-surface)}
.kp-section-art{display:block;width:100%;max-height:220px;object-fit:cover;margin-bottom:12px;border-radius:calc(var(--page-radius) / 2)}
.kp-section-heading{margin:0 0 6px;font-size:1.1rem}
.kp-section-text{margin:0;line-height:1.6;white-space:pre-line}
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
