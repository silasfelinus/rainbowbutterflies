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
.frs-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:#393b57;background:radial-gradient(circle at 8% 0,rgba(255,214,236,.6),transparent 30rem),radial-gradient(circle at 94% 6%,rgba(204,230,255,.62),transparent 30rem),#f8f7fc}
.frs-inner{display:grid;gap:22px;max-width:1100px;margin:0 auto}
.frs-back{justify-self:start;color:#6954a3;font-size:.85rem;font-weight:800;text-decoration:none}
.frs-back:focus-visible{outline:3px solid #7252c7;outline-offset:3px;border-radius:6px}
.frs-hero{display:grid;gap:10px}
.frs-kicker{margin:0;color:#7b63bd;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
.frs-hero h1{margin:0;color:#343653;font-size:clamp(2rem,6vw,3.8rem);line-height:1;overflow-wrap:anywhere}
.frs-lede{max-width:720px;margin:0;color:#6c7088;font-size:1rem;line-height:1.6}
@media(max-width:620px){.frs-shell{padding:16px}}
</style>
