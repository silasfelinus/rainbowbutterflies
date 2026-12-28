<script setup lang="ts">
import { computed } from 'vue'
import { botState, jobLine, kindIcon, kindLabel, type BotCard } from '~~/utils/collectiveContract'

// One bot as a card. With `choosing` set it is a button that picks the bot
// instead of a link to its page.
const props = defineProps<{ bot: BotCard; room?: string; choosing?: boolean; chosen?: boolean }>()
const emit = defineEmits<{ choose: [] }>()

const link = resolveComponent('NuxtLink')
const state = computed(() => botState(props.bot))
const jobs = computed(() => props.bot.schedules.filter((job) => !props.room || job.room === props.room))
const says = computed(() => props.bot.statement || props.bot.bio)
</script>

<template>
  <component
    :is="choosing ? 'button' : link"
    class="bc"
    :class="{ chosen }"
    v-bind="choosing ? { type: 'button', 'aria-pressed': chosen } : { to: `/bots/${bot.id}` }"
    @click="choosing && emit('choose')"
  >
    <span class="bc-art">
      <bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" />
      <span class="bc-kind" :class="bot.kind.toLowerCase()">{{ kindIcon(bot.kind) }} {{ kindLabel(bot.kind) }}</span>
      <span v-if="choosing" class="bc-tick" aria-hidden="true">{{ chosen ? '✓' : '' }}</span>
    </span>
    <span class="bc-words">
      <strong>{{ bot.name }}</strong>
      <span class="bc-says">“{{ says }}”</span>
      <span class="co-row">
        <template v-if="bot.mine">
          <span class="co-pill" :class="state.tone">{{ state.label }}</span>
          <span v-if="!bot.isPublic" class="co-pill">🔒 Private</span>
        </template>
        <span v-if="bot.isMature" class="co-pill mature">Mature</span>
        <small v-if="!bot.mine">by {{ bot.madeBy }}</small>
      </span>
      <small v-for="job in jobs" :key="job.id"><b v-if="!room">{{ job.roomLabel }}:</b> {{ jobLine(job) }}</small>
    </span>
  </component>
</template>

<style scoped>
.bc { display: grid; grid-template-rows: auto 1fr; min-width: 0; padding: 0; overflow: hidden; border: 3px solid #fff; border-radius: 24px; background: #fff; color: inherit; font: inherit; text-align: left; cursor: pointer; box-shadow: 0 8px 24px rgba(150, 50, 90, 0.12); transition: transform 0.15s ease, box-shadow 0.15s ease; }
.bc:hover { transform: translateY(-4px) rotate(-0.4deg); box-shadow: 0 16px 32px rgba(150, 50, 90, 0.2); }
.bc:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bc.chosen { border-color: var(--accent); background: var(--tint); }
.bc-art { position: relative; display: block; border-radius: 20px 20px 0 0; }
.bc-kind { position: absolute; left: 10px; bottom: 10px; padding: 4px 11px; border-radius: 999px; background: #ffd83d; color: var(--ink); font-size: 0.8rem; font-weight: 900; box-shadow: 0 3px 0 rgba(43, 18, 48, 0.3); }
.bc-kind.art { background: #ff8fc4; }
.bc-kind.director { background: #6fdcff; }
.bc-tick { position: absolute; top: 10px; right: 10px; display: grid; place-items: center; width: 36px; height: 36px; border: 3px solid #fff; border-radius: 50%; background: rgba(43, 18, 48, 0.45); color: #fff; font-weight: 900; }
.chosen .bc-tick { background: var(--accent); }
.bc-words { display: grid; align-content: start; gap: 6px; min-width: 0; padding: 12px 14px 14px; overflow-wrap: anywhere; }
.bc-words strong { font-size: 1.1rem; line-height: 1.15; }
.bc-says { display: -webkit-box; overflow: hidden; color: var(--ink); font-size: 0.92rem; line-height: 1.4; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
small { color: var(--muted); }
.mature { background: var(--ink); color: #ffd9ec; }
@media (prefers-reduced-motion: reduce) { .bc, .bc:hover { transform: none; transition: none; } }
</style>
