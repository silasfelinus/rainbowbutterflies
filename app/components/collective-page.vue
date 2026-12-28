<script setup lang="ts">
defineProps<{ icon: string; title: string; lede?: string; back?: { href: string; label: string } }>()
</script>

<template>
  <main id="main-content" class="co-page">
    <NuxtLink v-if="back" class="co-back" :to="back.href">← {{ back.label }}</NuxtLink>
    <header class="co-hero">
      <span class="co-art" aria-hidden="true">{{ icon }}</span>
      <div class="co-words">
        <h1>{{ title }}</h1>
        <p v-if="lede">{{ lede }}</p>
      </div>
      <div class="co-actions"><slot name="actions" /></div>
    </header>
    <slot />
  </main>
</template>

<style scoped>
.co-page { display: grid; align-content: start; gap: 16px; width: min(1100px, calc(100% - 32px)); margin: 0 auto; padding: clamp(16px, 3vh, 32px) 0 40px; }
.co-back { justify-self: start; color: var(--accent); font-weight: 800; }
.co-hero { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; padding: clamp(16px, 2.6vw, 24px); border-radius: 26px; background: linear-gradient(120deg, var(--tone), var(--tone-2)); color: var(--ink); box-shadow: 0 6px 0 var(--edge); }
.co-art { display: grid; place-items: center; width: 64px; height: 64px; flex: 0 0 auto; border-radius: 20px; background: #fff; font-size: 2.1rem; }
.co-words { flex: 1 1 14rem; min-width: 0; }
h1 { margin: 0; font-size: clamp(1.6rem, 3.2vw, 2.3rem); line-height: 1.05; overflow-wrap: anywhere; }
.co-words p { margin: 6px 0 0; font-size: 1rem; line-height: 1.45; }
.co-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.co-actions:empty { display: none; }
@media (max-width: 720px) {
  .co-page { width: calc(100% - 24px); padding-top: 12px; gap: 12px; }
  .co-art { width: 50px; height: 50px; border-radius: 16px; font-size: 1.6rem; }
}
</style>
