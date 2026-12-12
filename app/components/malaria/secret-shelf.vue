<script setup lang="ts">
import type { SecretVibeTile } from '~~/utils/secretVibeSpec'

// Hidden vibes that visitors have found. Shows nothing until the first find,
// so the shelf itself does not give the game away.
defineProps<{ tiles: SecretVibeTile[] }>()
</script>

<template>
  <section v-if="tiles.length" class="shelf" aria-labelledby="shelf-title">
    <h2 id="shelf-title">🗝️ Found by visitors</h2>
    <p class="shelf-lede">Hidden vibes that someone unlocked by suggesting them. There are more out there.</p>
    <nav class="shelf-grid" aria-label="Found vibes">
      <a
        v-for="tile in tiles"
        :key="tile.slug"
        class="shelf-tile"
        :href="`/malaria/${tile.slug}`"
        :style="{ '--from': tile.from, '--to': tile.to, '--ink': tile.ink }"
      >
        <span class="shelf-emoji" aria-hidden="true">{{ tile.emoji }}</span>
        <strong>{{ tile.name }}</strong>
        <small>{{ tile.tagline }}</small>
      </a>
    </nav>
  </section>
</template>

<style scoped>
.shelf{margin-top:18px}
h2{margin:0;color:#2a1d6b;font-size:1.25rem;font-weight:900}
.shelf-lede{margin:6px 0 12px;color:#6f6a88;font-size:.9rem}
.shelf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.shelf-tile{position:relative;display:flex;flex-direction:column;gap:6px;min-height:140px;padding:16px;border:3px dashed rgba(255,255,255,.6);border-radius:22px;background:linear-gradient(145deg,var(--from),var(--to));color:var(--ink);text-decoration:none;box-shadow:0 10px 24px rgba(30,20,70,.14);transition:transform .18s ease}
.shelf-tile:hover,.shelf-tile:focus-visible{transform:translateY(-4px) rotate(1deg)}
.shelf-emoji{font-size:2.2rem;line-height:1}
.shelf-tile small{font-size:.82rem;line-height:1.4;opacity:.9}
@media(prefers-reduced-motion:reduce){.shelf-tile{transition:none}.shelf-tile:hover,.shelf-tile:focus-visible{transform:none}}
@media(max-width:520px){.shelf-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
</style>
