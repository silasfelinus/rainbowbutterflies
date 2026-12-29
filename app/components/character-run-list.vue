<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { characterHref, type CharacterRun } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, shortTime } from '../composables/useCollective'

const ACTIONS: Record<string, string> = { POST: 'Text', IDEAS: 'Picture ideas', PICTURE: 'Picture', FILM: 'Film' }
const OUTCOMES: Record<string, string> = {
  WRITING: 'Writing', PUBLISHING: 'Publishing', POSTED: 'Done', REJECTED: 'Held back', FAILED: 'Failed', SKIPPED: 'Skipped',
}
const TRIGGERS: Record<string, string> = { SLOT: 'Scheduled run', NOW: 'Run now', POOL: 'Voted idea' }
const outcome = (run: CharacterRun) =>
  run.outcome === 'DRAWING' ? (run.action === 'FILM' ? 'Generating film' : 'Generating picture') : (OUTCOMES[run.outcome] ?? 'Recorded')

const runs = ref<CharacterRun[]>([])
const cursor = ref<number | null>(null)
const busy = ref(true)
const error = ref('')
let turn = 0

async function load(more = false) {
  const here = ++turn
  const after = more ? cursor.value : null
  busy.value = true
  error.value = ''
  try {
    const page = await callCollective<{ runs: CharacterRun[]; nextCursor: number | null }>('bots/runs', {
      query: after === null ? {} : { cursor: after },
    })
    if (here !== turn) return
    if (!Array.isArray(page?.runs)) throw new Error('Malformed run history.')
    const collected = new Map(more ? runs.value.map((run) => [run.id, run]) : [])
    for (const run of page.runs) collected.set(run.id, run)
    runs.value = [...collected.values()]
    cursor.value = typeof page.nextCursor === 'number' && page.nextCursor > 0 &&
      (after === null || page.nextCursor < after) ? page.nextCursor : null
  } catch (cause) {
    if (here !== turn) return
    const status = (cause as { status?: number } | null)?.status
    error.value = status === 404 ? 'The recorded runs list is not available yet.' : collectiveError(cause, 'Your recorded runs could not be loaded.')
  } finally {
    if (here === turn) busy.value = false
  }
}

onMounted(() => { void load() })
onUnmounted(() => { turn++ })
</script>

<template>
  <section class="runs">
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <p v-if="busy" class="co-note" role="status">Loading recorded runs.</p>
    <p v-else-if="!error && !runs.length" class="co-state">No runs have been recorded yet.</p>
    <ul v-if="runs.length" class="runs-list" aria-label="Recorded runs">
      <CharacterJobRow v-for="run in runs" :key="run.id" :character="run.bot">
        <p>{{ ACTIONS[run.action] ?? 'Work' }} · {{ run.roomLabel }}</p>
        <p class="co-note">{{ TRIGGERS[run.trigger] ?? 'Run' }} · <time :datetime="run.at">{{ shortTime(run.at) }}</time></p>
        <template #actions>
          <span class="co-pill" :class="{ on: run.outcome === 'POSTED', wait: run.outcome === 'FAILED' || run.outcome === 'REJECTED' }">{{ outcome(run) }}</span>
          <NuxtLink class="co-btn small" :to="characterHref(run.bot.id) + '?tab=log'" :aria-label="'View run log for ' + run.bot.name">View run log</NuxtLink>
        </template>
      </CharacterJobRow>
    </ul>
    <button v-if="error || cursor !== null" type="button" class="co-btn runs-more" :disabled="busy" @click="load(cursor !== null)">
      {{ error ? 'Try again' : 'Show older runs' }}
    </button>
  </section>
</template>

<style scoped>
.runs { display: grid; gap: 12px; }
.runs-list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.runs-more { justify-self: start; }
</style>