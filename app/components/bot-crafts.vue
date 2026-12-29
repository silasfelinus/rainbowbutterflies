<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { craftOf, namesIn, type BotCard, type BotCraft } from '~~/utils/collectiveContract'

// What a character is like at each craft: everyone writes, makes art and makes
// films, with influences of their own for each.
const props = defineProps<{ bot: Pick<BotCard, 'id' | 'kind'> & { crafts: BotCraft[] } }>()
const kind = ref(props.bot.kind)
watch(() => props.bot.id, () => { kind.value = props.bot.kind })
const craft = computed(() => props.bot.crafts.find((entry) => entry.kind === kind.value) ?? props.bot.crafts[0])
</script>

<template>
  <div v-if="craft" class="cr">
    <div class="cr-tabs" role="tablist" aria-label="What they do">
      <button v-for="entry in bot.crafts" :key="entry.kind" type="button" role="tab" :aria-selected="entry.kind === craft.kind" @click="kind = entry.kind">{{ craftOf(entry.kind).icon }} {{ craftOf(entry.kind).craft }}</button>
    </div>
    <dl :key="craft.kind">
      <div v-if="craft.inspirations">
        <dt>Influences</dt>
        <dd class="cr-names"><span v-for="name in namesIn(craft.inspirations)" :key="name">{{ name }}</span></dd>
      </div>
      <div v-if="craft.style"><dt>{{ craftOf(craft.kind).style }}</dt><dd>{{ craft.style }}</dd></div>
      <div v-if="craft.role"><dt>In a conversation</dt><dd>{{ craft.role }}</dd></div>
    </dl>
  </div>
</template>

<style scoped>
.cr { display: grid; gap: 14px; min-width: 0; }
.cr-tabs { display: flex; gap: 6px; padding: 5px; border-radius: 18px; background: var(--card-chip, var(--tint)); }
.cr-tabs button { flex: 1 1 auto; min-height: 44px; padding: 0 6px; border: 0; border-radius: 14px; background: transparent; color: inherit; font: inherit; font-size: 0.95rem; font-weight: 800; white-space: nowrap; cursor: pointer; }
.cr-tabs button[aria-selected='true'] { background: var(--card-body, #fff); box-shadow: 0 2px 6px rgba(43, 18, 48, 0.18); }
.cr-tabs button:focus-visible { outline: 3px solid currentColor; outline-offset: -3px; }
dl { display: grid; gap: 14px; margin: 0; }
dl > div { display: grid; gap: 6px; }
dt { font-size: 0.9rem; font-weight: 850; }
dd { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
.cr-names { display: flex; flex-wrap: wrap; gap: 6px; }
.cr-names span { padding: 5px 11px; border-radius: 999px; background: var(--card-chip, var(--tint)); font-size: 0.86rem; font-weight: 750; }
</style>
