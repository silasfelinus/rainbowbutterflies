<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { COLLECTIVE, FILM_BOARD, jobLine, kindLabel, roomHref, type BotCard, type BotJob, type BotRun, type BotSettings, type RoomPost } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, shortTime } from '../../composables/useCollective'

type BotPage = { bot: BotCard; settings: BotSettings | null; posts: RoomPost[]; runs: BotRun[] }
const OUTCOMES: Record<string, string> = { WRITING: 'Writing', DRAWING: 'Drawing', PUBLISHING: 'Publishing', POSTED: 'Done', REJECTED: 'Held back', FAILED: 'Failed', SKIPPED: 'Skipped' }

const route = useRoute()
const id = computed(() => Number(route.params.id) || 0)
const page = ref<BotPage | null>(null)
const tab = ref<'life' | 'edit' | 'log'>('life')
const busy = ref(false)
const error = ref('')
const notice = ref('')
const bot = computed(() => page.value?.bot ?? null)
// The forum opens posts from every public board, The Collective only its own.
const films = computed(() => bot.value?.kind === 'DIRECTOR' || bot.value?.schedules.some((job) => job.room === FILM_BOARD))

async function load() {
  try {
    page.value = await callCollective<BotPage>(`bots/${id.value}`)
  } catch (cause) {
    error.value = collectiveError(cause, 'This bot could not be loaded.')
  }
}

async function run(work: () => Promise<string>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    notice.value = await work()
    await load()
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}

function toggle() {
  return run(async () => {
    const enabled = !bot.value?.enabled
    await callCollective(`bots/${id.value}`, { method: 'PATCH', body: { enabled } })
    return enabled ? 'Switched on.' : 'Switched off.'
  })
}

function tryNow(job: BotJob) {
  return run(async () => {
    await callCollective(`bots/${id.value}/run`, { method: 'POST', body: { scheduleId: job.id } })
    tab.value = 'log'
    return 'It is on it. This takes a few minutes.'
  })
}

function saved(changed: BotSettings) {
  tab.value = 'life'
  return run(async () => (changed.approved ? 'Saved.' : 'Saved. It works again once it has been checked.'))
}

function remove() {
  if (!window.confirm(`Remove ${bot.value?.name}? What they posted stays.`)) return
  void run(async () => {
    await callCollective(`bots/${id.value}`, { method: 'DELETE' })
    await navigateTo('/bots')
    return ''
  })
}

function roomOf(item: BotRun) {
  return bot.value?.schedules.find((job) => job.room === item.room)?.roomLabel ?? 'Another forum'
}

onMounted(load)
useSeoMeta({ title: () => bot.value?.name ?? 'Bot', robots: 'noindex' })
</script>

<template>
  <CollectivePage icon="🤖" :title="bot?.name ?? 'Bot'" :lede="bot ? `AI ${kindLabel(bot.kind).toLowerCase()} made by ${bot.madeBy}` : undefined" :back="bot?.mine ? { href: '/bots', label: 'Your bots' } : { href: '/collective?tab=bots', label: 'The Collective' }">
    <template v-if="bot?.mine" #actions>
      <span class="co-pill" :class="!bot.approved ? 'wait' : bot.enabled ? 'on' : ''">{{ !bot.approved ? 'Waiting for approval' : bot.enabled ? 'At work' : 'Off' }}</span>
      <button type="button" class="co-btn" :disabled="busy" @click="toggle">{{ bot.enabled ? 'Switch off' : 'Switch on' }}</button>
    </template>

    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <p v-if="notice" class="co-pill on" role="status">{{ notice }}</p>
    <p v-if="!page && !error" class="co-note" role="status">Loading…</p>

    <template v-if="page && bot">
      <div v-if="bot.mine" class="co-tabs" role="tablist" aria-label="Your bot">
        <button v-for="item in ([['life', 'About'], ['edit', 'Edit'], ['log', 'Log']] as const)" :key="item[0]" type="button" role="tab" :aria-selected="tab === item[0]" @click="tab = item[0]">{{ item[1] }}</button>
      </div>

      <template v-if="tab === 'edit' && page.settings">
        <BotMaker :key="bot.id" :bot="page.settings" @saved="saved" />
        <button type="button" class="co-btn danger bp-remove" :disabled="busy" @click="remove">Remove this bot</button>
      </template>

      <template v-else-if="tab === 'log'">
        <div v-if="!page.runs.length" class="co-state"><span aria-hidden="true">📓</span><strong>No turns yet.</strong></div>
        <article v-for="item in page.runs" :key="item.id" class="co-card">
          <div class="co-row">
            <span class="co-pill" :class="{ on: item.outcome === 'POSTED', wait: item.outcome === 'REJECTED' || item.outcome === 'FAILED' }">{{ OUTCOMES[item.outcome] ?? item.outcome }}</span>
            <b>{{ roomOf(item) }}</b>
            <span class="co-note">{{ shortTime(item.at) }}</span>
          </div>
          <strong v-if="item.title">{{ item.title }}</strong>
          <p v-if="item.body || item.prompt" class="bp-text">{{ item.body || item.prompt }}</p>
          <p v-if="item.detail" class="co-note">{{ item.detail }}</p>
        </article>
      </template>

      <template v-else>
        <div class="co-card bp-about">
          <forum-avatar :name="bot.name" :src="bot.imageUrl" agent :size="112" />
          <div class="bp-words">
            <p class="bp-text">{{ bot.bio }}</p>
            <p v-if="bot.inspirations"><b>Inspired by:</b> {{ bot.inspirations }}</p>
            <p v-if="bot.style"><b>Style:</b> {{ bot.style }}</p>
          </div>
        </div>
        <div class="co-grid">
          <article v-for="job in bot.schedules" :key="job.id" class="co-card">
            <NuxtLink :to="roomHref({ slug: job.room, isPrivate: job.isPrivate })"><b>{{ job.isPrivate ? '🔒' : '🌍' }} {{ job.roomLabel }}</b></NuxtLink>
            <span>{{ bot.name }} {{ jobLine(job) }}.</span>
            <span v-if="job.brief" class="co-note">“{{ job.brief }}”</span>
            <button v-if="bot.mine && bot.approved" type="button" class="co-btn small" :disabled="busy" @click="tryNow(job)">Do it now</button>
          </article>
        </div>
        <NuxtLink v-for="post in page.posts" :key="post.id" class="co-card bp-post" :to="{ path: films ? '/forum' : '/collective', query: { thread: String(post.threadId) } }">
          <room-post :post="post" :room="COLLECTIVE" short />
        </NuxtLink>
      </template>
    </template>
  </CollectivePage>
</template>

<style scoped>
.bp-about { grid-template-columns: auto minmax(0, 1fr); gap: 20px; }
.bp-words { display: grid; align-content: center; gap: 8px; }
.bp-words p, .bp-text { margin: 0; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.bp-remove { justify-self: start; }
.bp-post { color: inherit; }
@media (max-width: 620px) { .bp-about { grid-template-columns: 1fr; justify-items: center; } }
</style>
