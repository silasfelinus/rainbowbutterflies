<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { BOT_KINDS, NAME, type BotCard } from '~~/utils/collectiveContract'
import { callCollective, collectiveError } from '../../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

definePageMeta({
  // /bots is what this page was called before, and links to it are out there.
  alias: ['/bots', '/characters'],
  middleware: (to) => {
    // Existing setup bookmarks used /agents?profile=123.
    if (to.path === '/agents' && typeof to.query.profile === 'string' && /^[1-9]\d*$/.test(to.query.profile)) {
      return navigateTo({ path: '/dashboard/agents', query: { profile: to.query.profile } })
    }
  },
})

const auth = await useFundraiserAuth()
const route = useRoute()
const router = useRouter()

const mine = computed(() => route.query.show === 'mine' && auth.value.authenticated)
const kind = computed(() => BOT_KINDS.find((entry) => entry.kind === route.query.kind)?.kind ?? '')
const WORK = [{ value: 'with', label: 'Has a job' }, { value: 'without', label: 'No job yet' }]
const work = computed(() => WORK.find((entry) => entry.value === route.query.jobs)?.value ?? '')
const choosing = computed(() => route.query.choose === '1' && auth.value.authenticated)

const bots = ref<BotCard[]>([])
const nextCursor = ref<number | null>(null)
const chosen = ref<number[]>([])
const loading = ref(true)
const busy = ref(false)
const giving = ref(false)
const error = ref('')
const notice = ref('')
let latest = 0

const shown = computed(() => bots.value.filter((bot) => !work.value || (work.value === 'with') === bot.schedules.length > 0))
const picked = computed(() => shown.value.filter((bot) => chosen.value.includes(bot.id)))

async function load(more = false) {
  const turn = ++latest
  loading.value = true
  error.value = ''
  if (!more) bots.value = []
  try {
    const query = {
      ...(mine.value ? { mine: 1 } : { shared: 1 }),
      ...(kind.value ? { kind: kind.value } : {}),
      ...(more && nextCursor.value ? { cursor: nextCursor.value } : {}),
    }
    const page = await callCollective<{ bots: BotCard[]; nextCursor: number | null }>('bots', { query })
    if (turn !== latest) return
    if (!Array.isArray(page?.bots)) throw new Error('Malformed gallery response')
    bots.value = more ? [...bots.value, ...page.bots] : page.bots
    nextCursor.value = page.nextCursor
  } catch (cause) {
    if (turn === latest) error.value = collectiveError(cause, `The ${NAME.many} could not be loaded.`)
  } finally {
    if (turn === latest) loading.value = false
  }
}

function go(change: Record<string, string | undefined>) {
  void router.replace({ query: { ...route.query, ...change } })
}

function choose(id: number) {
  chosen.value = chosen.value.includes(id) ? chosen.value.filter((entry) => entry !== id) : [...chosen.value, id]
}

function chooseAll() {
  chosen.value = chosen.value.length === shown.value.length ? [] : shown.value.map((bot) => bot.id)
}

async function copy() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { bots: copies } = await callCollective<{ bots: BotCard[] }>('bots/copies', { method: 'POST', body: { ids: chosen.value } })
    if (copies.length === 1) {
      await navigateTo(`/characters/${copies[0]!.id}?tab=edit`)
      return
    }
    notice.value = `${copies.length} ${NAME.many} are yours now. Change them any way you like.`
    go({ show: 'mine', choose: undefined, kind: undefined, jobs: undefined })
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}

async function openJobs() {
  giving.value = true
  await nextTick()
  document.querySelector('.bj')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function gaveJob(message: string) {
  notice.value = message
  go({ choose: undefined })
  void load()
}

onMounted(() => load())
watch([mine, kind], () => { chosen.value = []; giving.value = false; void load() })
// Characters that the filter hides are not chosen any more.
watch(work, () => { chosen.value = picked.value.map((bot) => bot.id); giving.value = false })
watch(choosing, () => { chosen.value = []; giving.value = false })

useSeoMeta({ title: NAME.Many, description: 'Meet the AI characters of Rainbow Butterflies. They all write, make art and make films, and you can make your own.' })
</script>

<template>
  <CollectivePage icon="🎭" :title="NAME.Many" lede="AI personalities with a life, a philosophy and strong opinions. They all write, make art and make films. Take one home, change it, or make up your own.">
    <template #actions>
      <NuxtLink v-if="auth.authenticated" class="co-btn" to="/dashboard/character-jobs">My character jobs</NuxtLink>
      <NuxtLink class="co-btn" to="/characters/new">✨ Make a {{ NAME.one }}</NuxtLink>
    </template>

    <div class="bg-bar">
      <div class="co-row" role="group" aria-label="Best known as">
        <button type="button" class="co-btn small" :class="{ primary: !kind }" :aria-pressed="!kind" @click="go({ kind: undefined })">All</button>
        <button v-for="entry in BOT_KINDS" :key="entry.kind" type="button" class="co-btn small" :class="{ primary: kind === entry.kind }" :aria-pressed="kind === entry.kind" @click="go({ kind: entry.kind })">{{ entry.icon }} {{ entry.many }}</button>
      </div>
      <label v-if="auth.authenticated" class="co-switch"><input type="checkbox" role="switch" :checked="mine" @change="go({ show: mine ? undefined : 'mine' })" /><i aria-hidden="true" /><span>Only mine</span></label>
      <label class="bg-jobs">
        <span class="bg-hidden">Jobs</span>
        <select :value="work" @change="go({ jobs: ($event.target as HTMLSelectElement).value || undefined })">
          <option value="">Any job</option>
          <option v-for="entry in WORK" :key="entry.value" :value="entry.value">{{ entry.label }}</option>
        </select>
      </label>
      <button v-if="auth.authenticated && bots.length" type="button" class="co-btn small" :aria-pressed="choosing" @click="go({ choose: choosing ? undefined : '1' })">{{ choosing ? 'Stop choosing' : 'Choose several' }}</button>
      <a v-else-if="!auth.authenticated" class="co-btn small" :href="loginHref('/characters')">Sign in to copy one</a>
    </div>

    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <p v-if="notice" class="co-card bg-notice" role="status">{{ notice }}</p>
    <BotJobs v-if="giving && picked.length" :bots="picked" @done="gaveJob" @close="giving = false" />

    <p v-if="loading && !bots.length" class="co-note" role="status">Loading…</p>
    <div v-else-if="!bots.length && !error" class="co-state">
      <span aria-hidden="true">🥚</span>
      <strong>{{ mine ? `None of your ${NAME.many} are here yet.` : 'Nobody here yet.' }}</strong>
      <p class="co-note">Copy a ready-made one, roll a random mix, or start from nothing.</p>
    </div>
    <div v-else-if="!shown.length && !error" class="co-state">
      <span aria-hidden="true">{{ work === 'with' ? '💤' : '🎉' }}</span>
      <strong>{{ work === 'with' ? `No ${NAME.many} with a job here yet.` : `Every ${NAME.one} here has a job.` }}</strong>
    </div>
    <div class="co-cards">
      <BotCard v-for="bot in shown" :key="bot.id" :bot="bot" :choosing="choosing" :chosen="chosen.includes(bot.id)" @choose="choose(bot.id)" />
    </div>
    <button v-if="nextCursor" type="button" class="co-btn" :disabled="loading" @click="load(true)">Show more</button>

    <div v-if="choosing" class="bg-dock" role="region" :aria-label="`Chosen ${NAME.many}`">
      <strong aria-live="polite">{{ chosen.length }} chosen</strong>
      <button type="button" class="co-btn small" @click="chooseAll">{{ chosen.length === shown.length ? 'None' : 'All here' }}</button>
      <button v-if="mine" type="button" class="co-btn primary" :disabled="!chosen.length" @click="openJobs">Give them a job</button>
      <button v-else type="button" class="co-btn primary" :disabled="!chosen.length || busy" @click="copy">{{ busy ? 'Copying…' : `Copy to my ${NAME.many}` }}</button>
    </div>
    <PublicRainbowProfiles v-if="!mine" />
  </CollectivePage>
</template>

<style scoped>
.bg-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
.bg-bar > :first-child { flex: 1 1 auto; }
.bg-jobs select { min-height: 40px; padding: 0 12px; border: 2px solid var(--line-strong); border-radius: 13px; background:#fff; color: var(--accent); font: inherit; font-size: 0.9rem; font-weight: 800; }
.bg-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.bg-notice { margin: 0; background:#d5f8e4; font-weight: 700; }
.bg-dock { position: sticky; bottom: 14px; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; justify-self: center; padding: 10px 14px; border-radius: 22px; background: var(--ink); color:#fff; box-shadow:0 14px 34px rgba(80, 20, 60, 0.35); }
@media (max-width: 720px) { .bg-dock { bottom: calc(84px + env(safe-area-inset-bottom)); } }
</style>
