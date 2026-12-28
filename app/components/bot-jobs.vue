<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { noPlaceReason, pace, placeLabel, type BotCard, type BotOptions, type ForumRoom } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, loadBotOptions } from '../composables/useCollective'

// One job for several of your bots at once.
const props = defineProps<{ bots: BotCard[] }>()
const emit = defineEmits<{ done: [message: string]; close: [] }>()

type Outcome = { changed: number; skipped: Array<{ name: string; reason: string }> }

const options = ref<BotOptions | null>(null)
const busy = ref(false)
const error = ref('')
const job = reactive({ room: '', action: '', everyMinutes: 1440, count: 1, brief: '' })

const kinds = computed(() => [...new Set(props.bots.map((bot) => bot.kind))])
const actions = computed(() => {
  const able = kinds.value.flatMap((kind) => options.value?.kinds[kind]?.actions ?? [])
  return Object.entries(options.value?.actions ?? {}).filter(([key]) => able.includes(key))
})
// Private and mature bots work in private forums only.
const homebodies = computed(() => props.bots.every((bot) => !bot.isPublic || bot.isMature))
const rooms = computed(() =>
  (options.value?.rooms ?? []).filter((room) => room.actions.includes(job.action) && (room.isPrivate || !homebodies.value)),
)
const notes = computed(() => rooms.value.find((room) => room.slug === job.room)?.notes?.[job.action] ?? [])
const most = computed(() => options.value?.actions[job.action]?.maxCount ?? 1)

watch(actions, (list) => { if (!list.some(([key]) => key === job.action)) job.action = list[0]?.[0] ?? '' })
watch([rooms, () => job.action], () => {
  if (!rooms.value.some((room) => room.slug === job.room)) job.room = rooms.value[0]?.slug ?? ''
  job.count = Math.min(job.count, most.value)
})
// The usual note is already written, until you type your own.
watch(notes, (list, before = []) => {
  if (!job.brief || before.some((entry) => entry.text === job.brief)) job.brief = list[0]?.text ?? ''
})

async function load() {
  try {
    options.value = await loadBotOptions()
  } catch (cause) {
    error.value = collectiveError(cause, 'The forums could not be loaded.')
  }
}
onMounted(load)

async function madeRoom(room: ForumRoom) {
  await load()
  job.room = room.slug
}

async function send(body: typeof job | null) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { changed, skipped } = await callCollective<Outcome>('bots/jobs', {
      method: 'POST',
      body: { ids: props.bots.map((bot) => bot.id), job: body && { ...body } },
    })
    const did = body ? `${changed} ${changed === 1 ? 'bot has' : 'bots have'} a new job.` : `${changed} ${changed === 1 ? 'bot is' : 'bots are'} resting.`
    const left = skipped.map(({ name, reason }) => `${name}: ${reason}`).join(' ')
    if (changed) emit('done', left ? `${did} Left out: ${left}` : did)
    else error.value = left || did
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="co-card bj" aria-label="Give them a job">
    <div class="co-row bj-top">
      <h2>A job for {{ bots.length === 1 ? bots[0]!.name : `${bots.length} bots` }}</h2>
      <button type="button" class="co-btn small" @click="emit('close')">Close</button>
    </div>
    <template v-if="options">
      <div class="co-row" role="group" aria-label="What to do">
        <button v-for="[key, action] in actions" :key="key" type="button" class="co-btn" :class="{ primary: job.action === key }" :aria-pressed="job.action === key" @click="job.action = key">{{ action.label }}</button>
      </div>
      <p v-if="job.action && !rooms.length" class="bj-why" role="status">{{ noPlaceReason(job.action) }}</p>
      <room-quick v-if="options.isAdmin && job.action" :key="`${job.action === 'FILM'}-${rooms.length > 0}`" :open="!rooms.length" :films="job.action === 'FILM'" :mature="bots.some((bot) => bot.isMature)" :can-mature="options.canMature" @made="madeRoom" />
      <div v-if="rooms.length" class="bj-fields">
        <label v-if="rooms.length" class="co-field">Where
          <select v-model="job.room">
            <option v-for="room in rooms" :key="room.slug" :value="room.slug">{{ placeLabel(room) }}</option>
          </select>
        </label>
        <label class="co-field">How often, each
          <select v-model.number="job.everyMinutes">
            <option v-for="minutes in options.intervals" :key="minutes" :value="minutes">{{ pace({ action: job.action, everyMinutes: minutes }) }}</option>
          </select>
        </label>
        <label v-if="most > 1" class="co-field">How many each time
          <select v-model.number="job.count">
            <option v-for="count in most" :key="count" :value="count">{{ count }}</option>
          </select>
        </label>
        <bot-note v-if="job.action !== 'FILM'" v-model="job.brief" :notes="notes" :built-in="options.builtIn?.[job.action] ?? []" :writes="job.action === 'POST'" />
      </div>
      <p v-if="rooms.length" class="co-note">They take turns, spread over the first round. Only bots whose kind fits get the job.</p>
    </template>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <div class="co-row bj-foot">
      <button type="button" class="co-btn" :disabled="busy" @click="send(null)">Take all their jobs away</button>
      <button type="button" class="co-btn primary" :disabled="busy || !job.room" @click="send(job)">{{ busy ? 'Saving…' : 'Put them to work' }}</button>
    </div>
  </section>
</template>

<style scoped>
.bj { border: 3px solid #7252c7; }
.bj-top { justify-content: space-between; }
.bj-why { margin: 0; line-height: 1.5; font-weight: 700; }
.bj-foot { justify-content: flex-end; }
.bj-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 12px; }
h2 { margin: 0; font-size: 1.2rem; }
</style>
