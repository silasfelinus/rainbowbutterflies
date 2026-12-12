<script setup lang="ts">
import { toRef } from 'vue'

const props = defineProps<{ slug: string; name: string }>()
const { up, down, shares, countsReady, myVote, thanks, vote } = useMalariaVotes(toRef(props, 'slug'))
</script>

<template>
  <section class="vote-strip" aria-labelledby="vote-title" data-testid="malaria-votes">
    <h2 id="vote-title">Did the {{ name }} vibe land?</h2>
    <div class="vote-buttons">
      <button
        type="button"
        class="vote vote-up"
        :aria-pressed="myVote === 'up'"
        data-testid="malaria-upvote"
        @click="vote('up')"
      >
        <span aria-hidden="true">👍</span>
        <span>Loved it</span>
        <span v-if="countsReady" class="count" :aria-label="`${up} up votes`">{{ up }}</span>
      </button>
      <button
        type="button"
        class="vote vote-down"
        :aria-pressed="myVote === 'down'"
        data-testid="malaria-downvote"
        @click="vote('down')"
      >
        <span aria-hidden="true">👎</span>
        <span>Not for me</span>
        <span v-if="countsReady" class="count" :aria-label="`${down} down votes`">{{ down }}</span>
      </button>
    </div>
    <p class="vote-note" aria-live="polite">
      <template v-if="thanks">Counted, thanks. Tap again to take it back.</template>
      <template v-else-if="countsReady && shares > 0">Shared {{ shares }} {{ shares === 1 ? 'time' : 'times' }} from this vibe.</template>
      <template v-else>Anonymous: we keep a tally, not who voted.</template>
    </p>
  </section>
</template>

<style scoped>
.vote-strip{position:relative;z-index:1;display:grid;justify-items:center;gap:10px;padding:22px 16px calc(96px + env(safe-area-inset-bottom));background:#17122e;color:#f4f0ff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center}
h2{margin:0;font-size:1rem;font-weight:900;letter-spacing:.01em}
.vote-buttons{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.vote{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border:2px solid rgba(255,255,255,.22);border-radius:999px;background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:.9rem;font-weight:800;cursor:pointer;transition:transform .15s ease,background .15s ease}
.vote:hover,.vote:focus-visible{background:rgba(255,255,255,.14)}
.vote:active{transform:scale(.96)}
.vote-up[aria-pressed='true']{border-color:#7ee0a5;background:rgba(126,224,165,.2)}
.vote-down[aria-pressed='true']{border-color:#ff9db0;background:rgba(255,157,176,.18)}
.count{min-width:1.6em;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.16);font-size:.78rem;font-variant-numeric:tabular-nums}
.vote-note{margin:0;color:rgba(244,240,255,.7);font-size:.75rem}
@media (prefers-reduced-motion: reduce){.vote{transition:none}.vote:active{transform:none}}
</style>
