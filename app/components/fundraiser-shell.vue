<script setup lang="ts">
defineProps<{ kicker: string; title: string; lede?: string; back?: { href: string; label: string } }>()
</script>

<template>
  <main id="main-content" class="frs-shell">
    <div class="frs-inner">
      <a v-if="back" class="frs-back" :href="back.href">← {{ back.label }}</a>
      <header class="frs-hero">
        <p class="frs-kicker">{{ kicker }}</p>
        <h1>{{ title }}</h1>
        <p v-if="lede" class="frs-lede">{{ lede }}</p>
        <slot name="actions" />
      </header>
      <slot />
    </div>
  </main>
</template>

<style scoped>
*{box-sizing:border-box}
.frs-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:var(--ink);background:transparent}
.frs-inner{display:grid;gap:22px;max-width:1100px;margin:0 auto}
.frs-back{justify-self:start;color:var(--accent);font-size:.85rem;font-weight:800;text-decoration:none}
.frs-back:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:6px}
.frs-hero{display:grid;gap:10px}
.frs-kicker{margin:0;color:var(--accent);font-size:0.8rem;font-weight:900;}
.frs-hero h1{margin:0;color:var(--ink);font-size:clamp(1.9rem,4.4vw,2.8rem);line-height:1;overflow-wrap:anywhere}
.frs-lede{max-width:720px;margin:0;color:var(--muted);font-size:1rem;line-height:1.6}
@media(max-width:620px){.frs-shell{padding:16px}}
</style>
