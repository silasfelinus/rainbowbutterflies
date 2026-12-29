<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { characterHref, jobLine, type BotCard } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, shortTime } from '../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../composables/useFundraisers'

definePageMeta({ path: '/dashboard/character-jobs' })
useSeoMeta({ title: 'My character jobs', robots: 'noindex, nofollow' })

const auth = await useFundraiserAuth()
const account = computed(() => auth.value.authenticated ? auth.value.user.id : null)
const bots = ref<BotCard[]>([])
const cursor = ref<number | null>(null)
const busy = ref(true)
const error = ref('')
let request = 0

const rows = computed(() => bots.value.flatMap((bot) => bot.schedules.map((job) => ({
  bot,
  job,
  status: !bot.approved ? 'Waiting for approval' : bot.enabled ? 'Scheduled' : 'Paused',
  due: bot.approved && bot.enabled && job.nextRunAt ? shortTime(job.nextRunAt) : '',
}))))

async function load(more = false) {
  const turn = ++request
  if (!more) {
    bots.value = []
    cursor.value = null
  }
  error.value = ''
  busy.value = Boolean(account.value)
  if (!account.value) return
  const after = cursor.value
  try {
    const page = await callCollective<{ bots: BotCard[]; nextCursor: number | null }>('bots', {
      query: { mine: 1, ...(more && after !== null ? { cursor: after } : {}) },
    })
    if (turn !== request) return
    if (!Array.isArray(page?.bots)) throw new Error('Could not read those jobs.')
    const now = new Map(bots.value.map((bot) => [bot.id, bot]))
    for (const bot of page.bots) if (bot.mine === true) now.set(bot.id, bot)
    bots.value = [...now.values()]
    cursor.value = typeof page.nextCursor === 'number' && page.nextCursor > (after ?? 0) ? page.nextCursor : null
  } catch (cause) {
    if (turn === request) error.value = collectiveError(cause, 'Your character jobs could not be loaded.')
  } finally {
    if (turn === request) busy.value = false
  }
}

onMounted(() => { void load() })
watch(account, () => { void load() })
</script>

<template>
  <CollectivePage icon="💼" title="My character jobs" lede="Recurring jobs for all your characters. View a run log to see what a character actually did." :back="{ href: '/dashboard', label: 'Back to my dashboard' }">
    <a v-if="!account" class="co-btn primary jobs-more" :href="loginHref('/dashboard/character-jobs')">Sign in to see your jobs</a>
    <template v-else>
      <p v-if="error" class="co-error" role="alert">{{ error }}</p>
      <p v-if="busy" class="co-note" role="status">Loading character jobs.</p>
      <div v-if="!rows.length && !busy && !error && cursor === null" class="co-state">
        <strong>No scheduled jobs yet.</strong>
        <NuxtLink class="co-btn" to="/characters?show=mine">My characters</NuxtLink>
      </div>
      <ul v-if="rows.length" class="jobs-list" aria-label="Scheduled jobs">
        <li v-for="{ bot, job, status, due } in rows" :key="bot.id + ':' + job.id" class="co-card job">
          <div class="job-face"><BotPortrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" /></div>
          <div class="job-copy">
            <strong>{{ bot.name }}</strong>
            <p>{{ jobLine(job) }} · {{ job.roomLabel }}</p>
            <p v-if="due && job.nextRunAt" class="co-note">Next due <time :datetime="job.nextRunAt">{{ due }}</time></p>
          </div>
          <div class="job-action">
            <span class="co-pill" :class="{ on: status === 'Scheduled' }">{{ status }}</span>
            <NuxtLink class="co-btn small" :to="characterHref(bot.id) + '?tab=edit'" :aria-label="'Jobs and edit for ' + bot.name">Jobs and edit</NuxtLink>
            <NuxtLink class="job-log" :to="characterHref(bot.id) + '?tab=log'" :aria-label="'View run log for ' + bot.name">View run log</NuxtLink>
          </div>
        </li>
      </ul>
      <button v-if="error || cursor !== null" type="button" class="co-btn jobs-more" :disabled="busy" @click="load(cursor !== null)">
        {{ error ? 'Try again' : 'Show more jobs' }}
      </button>
    </template>
  </CollectivePage>
</template>

<style scoped>
.jobs-list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.job { grid-template-columns: clamp(44px, 8vw, 62px) minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: clamp(10px, 2vw, 16px); }
.job-face { border-radius: 12px; }
.job-face :deep(.bot-portrait) { font-size: 1.4rem; }
.job-copy { min-width: 0; overflow-wrap: anywhere; }
.job-copy strong { display: block; line-height: 1.2; }
.job-copy p { margin: 4px 0 0; }
.job-action { display: grid; gap: 6px; justify-items: end; }
.job-action .co-btn { min-height: 44px; }
.job-log { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; font-weight: 750; color: var(--accent); }
.jobs-more { justify-self: start; }
@media (max-width: 520px) {
  .job { grid-template-columns: 48px minmax(0, 1fr); align-items: start; }
  .job-action { grid-column: 2; display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; }
}
</style>