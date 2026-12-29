<script setup lang="ts">
import { computed } from 'vue'
import { beliefsOf, namesIn, type BotCard } from '~~/utils/collectiveContract'

// What shaped a character: where they learned, who they read, what they
// believe. Their influences are something else and belong to each craft.
const props = defineProps<{ bot: Pick<BotCard, 'education' | 'philosophers' | 'philosophies'> }>()
const thinkers = computed(() => namesIn(props.bot.philosophers))
const beliefs = computed(() => beliefsOf(props.bot))
</script>

<template>
  <dl v-if="bot.education || thinkers.length || beliefs.length" class="mi">
    <div v-if="beliefs.length" class="mi-beliefs">
      <dt>🧭 Believes in</dt>
      <dd v-for="belief in beliefs" :key="belief.name"><b>{{ belief.name }}</b><span v-if="belief.says">{{ belief.says }}</span></dd>
    </div>
    <div v-if="thinkers.length">
      <dt>📚 Thinkers</dt>
      <dd class="mi-names"><span v-for="name in thinkers" :key="name">{{ name }}</span></dd>
    </div>
    <div v-if="bot.education">
      <dt>🎓 Education</dt>
      <dd>{{ bot.education }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.mi { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 16px 22px; margin: 0; }
.mi > div { display: grid; align-content: start; gap: 8px; min-width: 0; }
.mi-beliefs { grid-column: 1 / -1; }
.mi-beliefs dd { display: grid; gap: 2px; padding: 11px 14px; border-radius: 15px; background: var(--card-chip, var(--tint)); }
dt { font-size: 0.9rem; font-weight: 850; }
dd { margin: 0; line-height: 1.45; overflow-wrap: anywhere; }
.mi-names { display: flex; flex-wrap: wrap; gap: 6px; }
.mi-names span { padding: 5px 11px; border-radius: 999px; background: var(--card-chip, var(--tint)); font-size: 0.86rem; font-weight: 750; }
</style>
