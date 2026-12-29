<script setup lang="ts">
import { computed, ref } from 'vue'
import { beliefsOf, botState, characterHref, jobLine, kindIcon, kindLabel, type BotCard } from '~~/utils/collectiveContract'
import { cardColors } from '~~/utils/cardThemes'

// One character as a card, in the style of Kind Robots' galleries: a frame in
// its own colors, the portrait as the card, the name on it. A press turns it
// over; it is still a link, so it opens in a new tab like one. With `choosing`
// set it is a button that picks the character instead.
const props = defineProps<{ bot: BotCard; room?: string; choosing?: boolean; chosen?: boolean }>()
const emit = defineEmits<{ choose: [] }>()

const link = resolveComponent('NuxtLink')
const open = ref(false)
const state = computed(() => botState(props.bot))
const jobs = computed(() => (props.room ? props.bot.schedules.filter((job) => job.room === props.room) : []))
const beliefs = computed(() => beliefsOf(props.bot).slice(0, 3))
const says = computed(() => props.bot.statement || props.bot.bio)

function press(event: MouseEvent) {
  if (props.choosing) return emit('choose')
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  open.value = true
}
</script>

<template>
  <div class="bc-cell" :style="cardColors(bot.id)">
    <component
      :is="choosing ? 'button' : link"
      class="bc"
      :class="{ chosen }"
      v-bind="choosing ? { type: 'button', 'aria-pressed': chosen } : { to: characterHref(bot.id), 'aria-haspopup': 'dialog' }"
      @click.capture="press"
    >
      <span class="bc-art">
        <bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" />
        <span class="bc-badges">
          <span>{{ kindIcon(bot.kind) }} {{ kindLabel(bot.kind) }}</span>
          <span v-if="bot.isMature">Mature</span>
          <span v-if="bot.mine && !bot.isPublic">🔒 Private</span>
        </span>
        <span v-if="choosing" class="bc-tick" aria-hidden="true">{{ chosen ? '✓' : '' }}</span>
        <span class="bc-name">
          <strong>{{ bot.name }}</strong>
          <small>AI character by {{ bot.madeBy }}</small>
        </span>
      </span>
      <span class="bc-words">
        <span class="bc-says">“{{ says }}”</span>
        <span v-if="beliefs.length" class="bc-chips"><span v-for="belief in beliefs" :key="belief.name">{{ belief.name }}</span></span>
        <span v-if="bot.mine" class="bc-chips"><span class="co-pill" :class="state.tone">{{ state.label }}</span></span>
        <small v-for="job in jobs" :key="job.id">{{ jobLine(job) }}</small>
      </span>
    </component>
    <card-flip v-if="!choosing" v-model="open" :label="bot.name">
      <template #default="{ close }"><bot-card-back :bot="bot" @close="close" /></template>
    </card-flip>
  </div>
</template>

<style scoped>
.bc-cell { display: grid; min-width: 0; }
.bc { display: grid; grid-template-rows: auto 1fr; width: 100%; min-width: 0; padding: 9px; border: 0; border-radius: 28px; background: linear-gradient(150deg, var(--card-from), var(--card-to)); color: var(--card-ink); font: inherit; text-align: left; cursor: pointer; box-shadow: 0 10px 24px rgba(43, 18, 48, 0.2); transition: transform 0.18s ease, box-shadow 0.18s ease; }
.bc:hover { transform: translateY(-5px) rotate(-0.5deg); box-shadow: 0 18px 34px rgba(43, 18, 48, 0.28); }
.bc:focus-visible { outline: 4px solid var(--ink); outline-offset: 3px; }
.bc.chosen { outline: 5px solid var(--accent); outline-offset: 2px; }
.bc-art { position: relative; display: block; overflow: hidden; border-radius: 20px 20px 0 0; }
.bc-art :deep(.bot-portrait) { aspect-ratio: 4 / 5; border-radius: 0; font-size: 5rem; }
.bc-badges { position: absolute; inset: 10px 52px auto 10px; display: flex; flex-wrap: wrap; gap: 5px; }
.bc-badges span { padding: 4px 10px; border-radius: 999px; background: rgba(20, 6, 26, 0.68); color: #fff; font-size: 0.78rem; font-weight: 800; }
.bc-tick { position: absolute; top: 10px; right: 10px; display: grid; place-items: center; width: 36px; height: 36px; border: 3px solid #fff; border-radius: 50%; background: rgba(43, 18, 48, 0.45); color: #fff; font-weight: 900; }
.chosen .bc-tick { background: var(--accent); }
.bc-name { position: absolute; inset: auto 0 0; display: grid; gap: 3px; padding: 64px 14px 12px; background: linear-gradient(transparent, rgba(16, 4, 22, 0.88) 62%); color: #fff; }
.bc-name strong { font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif; font-size: 1.32rem; line-height: 1.12; overflow-wrap: anywhere; }
.bc-name small { font-size: 0.8rem; opacity: 0.86; }
.bc-words { display: grid; align-content: start; gap: 10px; min-width: 0; padding: 12px 13px 14px; border-radius: 0 0 20px 20px; background: var(--card-body); overflow-wrap: anywhere; }
.bc-says { display: -webkit-box; overflow: hidden; font-size: 0.93rem; line-height: 1.42; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.bc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.bc-chips span:not(.co-pill) { padding: 4px 10px; border-radius: 999px; background: var(--card-chip); font-size: 0.78rem; font-weight: 750; }
@media (prefers-reduced-motion: reduce) { .bc, .bc:hover { transform: none; transition: none; } }
</style>
