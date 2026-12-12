<script setup lang="ts">
import { computed, ref } from 'vue'

// Minimalist: a white page and a dot. Each press of the dot adds one word.
// "less" takes one away. That is all. That is the point.
const { fundraiserUrl, fundraiserLabel, facts } = useMalariaPitch()

const words = [
  'Malaria.',
  'Night.',
  'Mosquitoes.',
  'Children.',
  `${facts.deathsPerYear}.`,
  'Nets.',
  `$${facts.netCostUsd}.`,
  `${facts.peoplePerNet} people.`,
  'You.',
] as const

const shown = ref(0)
const enough = ref(false)
const complete = computed(() => shown.value >= words.length)
const visible = computed(() => words.slice(0, shown.value))

function more() {
  if (complete.value) {
    enough.value = true
    return
  }
  shown.value++
}

function less() {
  enough.value = false
  if (shown.value > 0) shown.value--
}
</script>

<template>
  <main id="main-content" class="minimalist">
    <h1 class="sr">Against Malaria, minimally</h1>

    <div class="field">
      <p class="sentence" aria-live="polite">
        <span v-for="(w, i) in visible" :key="i" class="word">{{ w }}</span>
        <a
          v-if="complete"
          class="end-link"
          :href="fundraiserUrl"
          target="_blank"
          rel="noopener noreferrer"
        >Give.</a>
      </p>

      <div class="sleeper" :class="{ covered: enough }">
        <svg v-if="enough" class="canopy" viewBox="0 0 60 60" aria-hidden="true">
          <path d="M8 52 L8 24 Q30 2 52 24 L52 52" />
        </svg>
      <button
        class="dot"
        type="button"
        :aria-label="complete ? 'Nothing more' : 'One more word'"
        @click="more"
      />

      </div>

      <p class="enough" aria-live="polite">{{ enough ? 'Enough. One net, one sleeper, one night.' : '' }}</p>
    </div>

    <div class="corner-left">
      <button class="less" type="button" :disabled="shown === 0" aria-label="Less. Remove one word" @click="less">less</button>
      <span class="count" aria-hidden="true">{{ shown }}/{{ words.length }}</span>
    </div>

    <footer class="foot">
      <a class="foot-link" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a>
      <p v-if="complete" class="notes">
        {{ facts.deathsPerYear }}: malaria deaths, {{ facts.deathsYear }} ({{ facts.whoSource }}).
        A net: {{ facts.netCostLabel }}, about {{ facts.peoplePerNet }} people.
        Mosquitoes bite dusk to dawn.
      </p>
      <p class="notes">To the Against Malaria Foundation. Not to us. Fundraiser named for AMI, an AI.</p>
    </footer>
  </main>
</template>

<style scoped>
.minimalist{position:relative;display:flex;flex-direction:column;min-height:100dvh;overflow:hidden;padding:24px 24px 130px;background:#fff;color:#111;font-family:'Helvetica Neue',Helvetica,Arial,system-ui,sans-serif}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.field{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:48px;min-height:60dvh}
.sentence{display:flex;flex-wrap:wrap;justify-content:center;gap:.2em .6em;max-width:min(520px,100%);min-height:1.4em;margin:0;font-size:13px;font-weight:300;letter-spacing:.04em;line-height:1.4;text-align:center}
.word{animation:appear 1.2s ease both}
.end-link{color:#111;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;animation:appear 2s ease both}
.end-link:hover{text-decoration-thickness:2px}
@keyframes appear{from{opacity:0}to{opacity:1}}
.dot{width:10px;height:10px;padding:0;border:0;border-radius:50%;background:#111;cursor:pointer;transition:transform .4s ease}
.dot:hover{transform:scale(1.25)}
.dot::before{content:'';display:block;margin:-17px;width:44px;height:44px}
.dot:focus-visible,.less:focus-visible,.end-link:focus-visible,.foot-link:focus-visible{outline:1px solid #111;outline-offset:6px}
.enough{min-height:1em;margin:0;font-size:10px;letter-spacing:.1em;color:#999}
.corner-left{position:absolute;top:22px;left:24px;display:flex;align-items:baseline;gap:14px}
.less{padding:8px 0;border:0;background:none;color:#111;font:inherit;font-size:11px;letter-spacing:.08em;cursor:pointer}
.less:disabled{color:#ccc;cursor:default}
.count{font-size:10px;color:#bbb;font-variant-numeric:tabular-nums}
.foot{display:grid;gap:6px;max-width:420px}
.foot-link{justify-self:start;max-width:100%;font-size:11px;color:#111;word-break:break-all;text-decoration:underline;text-underline-offset:2px;text-decoration-thickness:1px}
.notes{margin:0;font-size:10px;line-height:1.6;color:#999}
.sleeper{position:relative;display:grid;place-items:center;width:60px;height:60px}
.sleeper .dot{position:relative;z-index:1;margin-top:14px}
.canopy{position:absolute;inset:0;width:60px;height:60px;fill:none;stroke:#111;stroke-width:1;stroke-dasharray:120;stroke-dashoffset:120;animation:draw 3s ease forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.sleeper.covered .dot{transform:none;cursor:default}
@media(prefers-reduced-motion:reduce){
  .canopy{stroke-dashoffset:0}
  .minimalist *{animation:none!important;transition:none!important}
}
</style>
