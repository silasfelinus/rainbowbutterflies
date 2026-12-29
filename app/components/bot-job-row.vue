<script setup lang="ts">
import { computed } from 'vue'
import { pace, placeLabel, type BotOptions } from '~~/utils/collectiveContract'
import { movedJob, notesFor, roomsFor, type JobDraft } from '~~/utils/botJobs'

// One job on one card: what, where and how often as dropdowns, all filled in.
const props = defineProps<{ options: BotOptions; actions: string[]; homebody: boolean; editing?: boolean; removable?: boolean }>()
const job = defineModel<JobDraft>({ required: true })
const emit = defineEmits<{ remove: [] }>()

const ICONS: Record<string, string> = { POST: '💬', IDEAS: '💡', PICTURE: '🖼️', FILM: '🎬' }
const action = computed(() => props.options.actions[job.value.action])
const rooms = computed(() => roomsFor(props.options, job.value.action, props.homebody))
// A job that no forum takes can't be picked.
const choices = computed(() => props.actions.filter((key) => key === job.value.action || roomsFor(props.options, key, props.homebody).length))
const most = computed(() => action.value?.maxCount ?? 1)

function move(change: Partial<Pick<JobDraft, 'room' | 'action'>>) {
  job.value = movedJob(props.options, job.value, change, props.homebody)
}
function set(change: Partial<JobDraft>) {
  job.value = { ...job.value, ...change }
}
const numberOf = (event: Event) => Number((event.target as HTMLSelectElement).value)
const textOf = (event: Event) => (event.target as HTMLSelectElement).value
</script>

<template>
  <article class="jr">
    <header class="jr-top">
      <span class="jr-icon" aria-hidden="true">{{ ICONS[job.action] ?? '⭐' }}</span>
      <h3>{{ action?.label ?? 'Job' }}</h3>
      <button v-if="removable" type="button" class="jr-x" :aria-label="`Remove this job: ${action?.label ?? ''}`" @click="emit('remove')">✕</button>
    </header>
    <div class="jr-picks">
      <label v-if="choices.length > 1" class="co-field">Job
        <select :value="job.action" @change="move({ action: textOf($event) })">
          <option v-for="key in choices" :key="key" :value="key">{{ options.actions[key]?.label }}</option>
        </select>
      </label>
      <label class="co-field">Where
        <select :value="job.room" @change="move({ room: textOf($event) })">
          <option v-for="room in rooms" :key="room.slug" :value="room.slug">{{ placeLabel(room) }}</option>
        </select>
      </label>
      <label class="co-field">How often
        <select :value="job.everyMinutes" @change="set({ everyMinutes: numberOf($event) })">
          <option v-for="minutes in options.intervals" :key="minutes" :value="minutes">{{ pace({ action: job.action, everyMinutes: minutes }) }}</option>
        </select>
      </label>
      <label v-if="most > 1" class="co-field">How many
        <select :value="job.count" @change="set({ count: numberOf($event) })">
          <option v-for="count in most" :key="count" :value="count">{{ count }} each time</option>
        </select>
      </label>
      <bot-note
        v-if="job.action !== 'FILM'"
        :key="`${job.room} ${job.action}`"
        :model-value="job.brief"
        :notes="notesFor(options, job)"
        :built-in="options.builtIn?.[job.action] ?? []"
        :writes="job.action === 'POST'"
        :editing="editing"
        @update:model-value="set({ brief: $event })"
      />
      <p v-else class="co-note jr-film">Picks the pitch they like best and films it.</p>
    </div>
  </article>
</template>

<style scoped>
.jr { display: grid; gap: 12px; min-width: 0; padding: 16px; border-radius: 20px; background: var(--tint); }
.jr-top { display: flex; align-items: center; gap: 10px; }
.jr-icon { display: grid; place-items: center; width: 40px; height: 40px; flex: 0 0 auto; border-radius: 13px; background: linear-gradient(140deg, var(--tone), var(--tone-2)); font-size: 1.3rem; }
h3 { flex: 1; margin: 0; font-size: 1.1rem; }
.jr-x { width: 44px; height: 44px; border: 0; border-radius: 50%; background:#fff; color: var(--muted); font: inherit; font-weight: 900; cursor: pointer; }
.jr-x:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
.jr-picks { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10.5rem), 1fr)); gap: 12px; }
.jr-film { grid-column: 1 / -1; margin: 0; }
</style>
