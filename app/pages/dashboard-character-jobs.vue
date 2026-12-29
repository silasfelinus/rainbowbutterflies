<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { characterHref, jobLine, type BotCard } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, shortTime } from '../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../composables/useFundraisers'

definePageMeta({ path: '/dashboard/character-jobs' })
useSeoMeta({ title: 'My character jobs', robots: 'noindex, nofollow' })

const auth = await useFundraiserAuth()
const route = useRoute()
const showingRuns = computed(() => route.query.view === 'runs')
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

onMounted(() => { if (!showingRuns.value) void load() })
watch(account, () => { void load() })
watch(showingRuns, (runs) => { if (!runs) void load() })
</script>

<template>
  <CollectivePage icon="💼" title="My character jobs" lede="Recurring schedules and recorded runs for all your characters." :back="{ href: '/dashboard', label: 'Back to my dashboard' }">
    <a v-if="!account" class="co-btn primary jobs-more" :href="loginHref('/dashboard/character-jobs')">Sign in to see your jobs</a>
    <nav v-if="account" class="co-row" aria-label="Character jobs views">
      <NuxtLink class="co-btn" :class="{ primary: !showingRuns }" :aria-current="!showingRuns ? 'page' : 'false'" to="/dashboard/character-jobs">Schedules</NuxtLink>
      <NuxtLink class="co-btn" :class="{ primary: showingRuns }" :aria-current="showingRuns ? 'page' : 'false'" to="/dashboard/character-jobs?view=runs">Recorded runs</NuxtLink>
    </nav>
    <CharacterRunList v-if="account && showingRuns" :key="account" />
    <template v-else-if="account">
      <p v-if="error" class="co-error" role="alert">{{ error }}</p>
      <p v-if="busy" class="co-note" role="status">Loading character jobs.</p>
      <div v-if="!rows.length && !busy && !error && cursor === null" class="co-state">
        <strong>No scheduled jobs yet.</strong>
        <NuxtLink class="co-btn" to="/characters?show=mine">My characters</NuxtLink>
      </div>
      <ul v-if="rows.length" class="jobs-list" aria-label="Scheduled jobs">
        <CharacterJobRow v-for="{ bot, job, status, due } in rows" :key="bot.id + ':' + job.id" :character="bot">
          <p>{{ jobLine(job) }} · {{ job.roomLabel }}</p>
          <p v-if="due && job.nextRunAt" class="co-note">Next due <time :datetime="job.nextRunAt">{{ due }}</time></p>
          <template #actions>
            <span class="co-pill" :class="{ on: status === 'Scheduled' }">{{ status }}</span>
            <NuxtLink class="co-btn small" :to="characterHref(bot.id) + '?tab=edit'" :aria-label="'Jobs and edit for ' + bot.name">Jobs and edit</NuxtLink>
            <NuxtLink class="job-log" :to="characterHref(bot.id) + '?tab=log'" :aria-label="'View run log for ' + bot.name">View run log</NuxtLink>
          </template>
        </CharacterJobRow>
      </ul>
      <button v-if="error || cursor !== null" type="button" class="co-btn jobs-more" :disabled="busy" @click="load(cursor !== null)">
        {{ error ? 'Try again' : 'Show more jobs' }}
      </button>
    </template>
  </CollectivePage>
</template>

<style scoped>
.jobs-list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.job-log { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; font-weight: 750; color: var(--accent); }
.jobs-more { justify-self: start; }
</style>