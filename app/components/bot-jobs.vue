<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NAME, noPlaceReason, type BotCard, type BotOptions, type ForumRoom } from '~~/utils/collectiveContract'
import { actionsFor, movedJob, roomsFor, usualJob, usualJobs, type JobDraft } from '~~/utils/botJobs'
import { callCollective, collectiveError, loadBotOptions } from '../composables/useCollective'

// One job for several of your characters at once.
const props = defineProps<{ bots: BotCard[] }>()
const emit = defineEmits<{ done: [message: string]; close: [] }>()

type Outcome = { changed: number; skipped: Array<{ name: string; reason: string }> }
const FACES = 8

const options = ref<BotOptions | null>(null)
const busy = ref(false)
const error = ref('')
const job = ref<JobDraft | null>(null)
const swap = ref(true)

const actions = computed(() => {
  // Known-for crafts first, so the first job on offer is one that suits them.
  const crafts = props.bots.flatMap((bot) => bot.crafts.map((craft, index) => ({ kind: craft.kind, index })))
  return options.value ? actionsFor(options.value, crafts.sort((a, b) => a.index - b.index).map((craft) => craft.kind)) : []
})
// Private and mature characters work in private forums only.
const homebody = computed(() => props.bots.every((bot) => !bot.isPublic || bot.isMature))
const wanted = computed(() => job.value?.action ?? actions.value[0] ?? '')
// The same kind of job that some of them already have in another public forum.
const already = computed(() => !options.value?.usualJobs ? 0 : props.bots.filter((bot) => bot.schedules.some((has) => !has.isPrivate && has.action === job.value?.action && has.room !== job.value?.room)).length)
const placed = computed(() => Boolean(options.value && roomsFor(options.value, wanted.value, homebody.value).length))

async function load() {
  try {
    options.value = await loadBotOptions()
    const kinds = [...new Set(props.bots.map((bot) => bot.kind))]
    job.value ??= (kinds.length === 1 ? usualJobs(options.value, kinds[0]!, homebody.value)[0] : null)
      ?? (actions.value[0] ? usualJob(options.value, actions.value[0], homebody.value) : null)
  } catch (cause) {
    error.value = collectiveError(cause, 'The forums could not be loaded.')
  }
}
onMounted(load)

async function madeRoom(room: ForumRoom) {
  await load()
  if (!options.value) return
  const start = job.value ?? usualJob(options.value, wanted.value, homebody.value)
  if (start) job.value = movedJob(options.value, start, { room: room.slug }, homebody.value)
}

async function send(body: JobDraft | null) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { changed, skipped } = await callCollective<Outcome>('bots/jobs', {
      method: 'POST',
      body: { ids: props.bots.map((bot) => bot.id), job: body && { ...body }, ...(body && already.value ? { replace: swap.value } : {}) },
    })
    const did = body ? `${changed} ${changed === 1 ? `${NAME.one} has` : `${NAME.many} have`} a new job.` : `${changed} ${changed === 1 ? `${NAME.one} is` : `${NAME.many} are`} resting.`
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
    <div class="bj-top">
      <div class="bj-faces" aria-hidden="true">
        <span v-for="bot in bots.slice(0, FACES)" :key="bot.id"><bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" /></span>
        <b v-if="bots.length > FACES">+{{ bots.length - FACES }}</b>
      </div>
      <h2>A job for {{ bots.length === 1 ? bots[0]!.name : `${bots.length} ${NAME.many}` }}</h2>
      <button type="button" class="co-btn small" @click="emit('close')">Close</button>
    </div>
    <template v-if="options">
      <bot-job-row v-if="job" v-model="job" :options="options" :actions="actions" :homebody="homebody" />
      <p v-else class="bj-why" role="status">{{ noPlaceReason(wanted) }}</p>
      <room-quick v-if="options.isAdmin && homebody" :key="`${wanted === 'FILM'}-${placed}`" :open="!placed" :films="wanted === 'FILM'" :mature="bots.some((bot) => bot.isMature)" :can-mature="options.canMature" @made="madeRoom" />
      <label v-if="job && already" class="co-switch"><input v-model="swap" type="checkbox" role="switch" /><i aria-hidden="true" /><span>Instead of the same job elsewhere <small class="co-note">{{ already }} {{ already === 1 ? 'has' : 'have' }} one now. Off adds this one beside it.</small></span></label>
      <p v-if="job && bots.length > 1" class="co-note">They take turns, spread over the first round.</p>
    </template>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <div class="co-row bj-foot">
      <button type="button" class="co-btn small" :disabled="busy" @click="send(null)">Take all their jobs away</button>
      <button type="button" class="co-btn primary" :disabled="busy || !job" @click="send(job)">{{ busy ? 'Saving…' : 'Put them to work' }}</button>
    </div>
  </section>
</template>

<style scoped>
.bj { border: 4px solid var(--tone); }
.bj-top { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.bj-faces { display: flex; align-items: center; }
.bj-faces span { display: block; width: 46px; height: 46px; margin-right: -12px; border:3px solid #fff; border-radius: 50%; overflow: hidden; }
.bj-faces b { margin-left: 18px; color: var(--muted); }
.bj-faces :deep(.bot-portrait) { font-size: 1.2rem; }
h2 { flex: 1 1 12rem; margin: 0 0 0 6px; font-size: 1.25rem; }
.bj-why { margin: 0; line-height: 1.5; font-weight: 700; }
.bj-foot { justify-content: space-between; }
</style>
