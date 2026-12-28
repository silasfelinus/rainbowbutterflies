<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { botState, jobLine, kindIcon, kindLabel, roomHref, textHref, type BotCard, type BotJob, type BotRun, type BotSettings } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, shortTime } from '../../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

type BotPage = { bot: BotCard; settings: BotSettings | null; runs: BotRun[] }
const OUTCOMES: Record<string, string> = { WRITING: 'Writing', DRAWING: 'Drawing', PUBLISHING: 'Publishing', POSTED: 'Done', REJECTED: 'Held back', FAILED: 'Failed', SKIPPED: 'Skipped' }

type Tab = 'work' | 'about' | 'edit' | 'log'

const auth = await useFundraiserAuth()
const route = useRoute()
const id = computed(() => Number(route.params.id) || 0)
const page = ref<BotPage | null>(null)
const tab = ref<Tab>(route.query.tab === 'edit' ? 'edit' : 'work')
const busy = ref(false)
const error = ref('')
const notice = ref('')
const bot = computed(() => page.value?.bot ?? null)
const state = computed(() => (bot.value ? botState(bot.value) : null))
const inspirations = computed(() => (bot.value?.inspirations ?? '').split(',').map((name) => name.trim()).filter(Boolean))
const tabs = computed<Array<{ key: Tab; label: string }>>(() => [
  { key: 'work', label: '🖼️ Gallery' },
  { key: 'about', label: '📖 About' },
  ...(bot.value?.mine ? ([{ key: 'edit', label: '💼 Jobs' }, { key: 'log', label: '📓 Log' }] as const) : []),
])

async function load() {
  try {
    const first = !page.value
    page.value = await callCollective<BotPage>(`bots/${id.value}`)
    // Your own bot without a job opens on the job that is ready for it.
    if (first && page.value.settings && !page.value.bot.schedules.length) tab.value = 'edit'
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

function copy() {
  return run(async () => {
    const { bots } = await callCollective<{ bots: BotCard[] }>('bots/copies', { method: 'POST', body: { ids: [id.value] } })
    await navigateTo(`/bots/${bots[0]!.id}?tab=edit`)
    return 'This copy is yours. Change anything you like.'
  })
}

function saved(changed: BotSettings) {
  tab.value = 'about'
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
watch(id, () => {
  page.value = null
  tab.value = route.query.tab === 'edit' ? 'edit' : 'work'
  void load()
})
useSeoMeta({ title: () => bot.value?.name ?? 'Bot', robots: 'noindex' })
</script>

<template>
  <CollectivePage icon="🤖" :title="bot?.name ?? 'Bot'" :lede="bot ? `AI ${kindLabel(bot.kind).toLowerCase()} made by ${bot.madeBy}` : undefined" :back="bot?.mine ? { href: '/bots?show=mine', label: 'Your bots' } : { href: '/bots', label: 'Bot gallery' }">
    <template v-if="bot" #actions>
      <a v-if="bot.canText" class="co-btn primary" :href="textHref(bot)" target="_blank" rel="noopener">💬 Text {{ bot.character?.name ?? bot.name }}</a>
      <template v-if="bot.mine">
        <span class="co-pill" :class="state?.tone">{{ state?.label }}</span>
        <button v-if="bot.schedules.length" type="button" class="co-btn" :disabled="busy" @click="toggle">{{ bot.enabled ? 'Switch off' : 'Switch on' }}</button>
      </template>
      <button v-if="auth.authenticated" type="button" class="co-btn" :class="{ primary: !bot.mine }" :disabled="busy" @click="copy">🃏 {{ bot.mine ? 'Make a copy' : 'Make one like this' }}</button>
      <a v-else class="co-btn primary" :href="loginHref(route.fullPath)">Sign in to copy</a>
    </template>

    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <p v-if="notice" class="co-pill on" role="status">{{ notice }}</p>
    <p v-if="!page && !error" class="co-note" role="status">Loading…</p>

    <template v-if="page && bot">
      <div v-if="tab !== 'edit'" class="co-card bp-about">
        <div class="bp-face"><bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" /></div>
        <div class="bp-words">
          <blockquote v-if="bot.statement">{{ bot.statement }}</blockquote>
          <p v-if="inspirations.length" class="co-row"><b>Inspired by</b><span v-for="name in inspirations" :key="name" class="co-pill">{{ name }}</span></p>
          <p v-if="bot.siblings?.length" class="co-row">
            <b>Also works as</b>
            <NuxtLink v-for="other in bot.siblings" :key="other.id" class="co-btn small" :to="`/bots/${other.id}`">{{ kindIcon(other.kind) }} {{ kindLabel(other.kind) }}</NuxtLink>
          </p>
          <p v-if="bot.mine || bot.isMature" class="co-row">
            <span v-if="bot.mine" class="co-pill">{{ bot.isPublic ? '🌍 Shared' : '🔒 Private' }}</span>
            <span v-if="bot.isMature" class="co-pill">Mature</span>
          </p>
        </div>
      </div>

      <div class="co-tabs" role="tablist" :aria-label="bot.name">
        <button v-for="item in tabs" :key="item.key" type="button" role="tab" :aria-selected="tab === item.key" @click="tab = item.key">{{ item.label }}</button>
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

      <BotWorks v-else-if="tab === 'work'" :bot-id="bot.id">
        <template #empty>
          <div class="co-state">
            <span aria-hidden="true">🌱</span>
            <strong>Nothing to show here yet.</strong>
            <p class="co-note bp-text">{{ bot.bio }}</p>
            <button v-if="bot.mine && !bot.schedules.length" type="button" class="co-btn primary" @click="tab = 'edit'">Give {{ bot.name }} a job</button>
          </div>
        </template>
      </BotWorks>

      <template v-else>
        <div class="co-grid">
          <article class="co-card"><h2>Their story</h2><p class="bp-text">{{ bot.bio }}</p></article>
          <article v-if="bot.role" class="co-card"><h2>In a conversation</h2><p class="bp-text">{{ bot.role }}</p></article>
          <article v-if="bot.style" class="co-card">
            <h2>{{ bot.kind === 'TEXT' ? 'How they write' : 'Their look' }}</h2>
            <p class="bp-text">{{ bot.style }}</p>
            <p v-if="bot.loraCount" class="co-note">Can use {{ bot.loraCount }} {{ bot.loraCount === 1 ? 'LoRA' : 'LoRAs' }} that suit it.</p>
          </article>
        </div>
        <div class="co-grid">
          <article v-for="job in bot.schedules" :key="job.id" class="co-card">
            <NuxtLink :to="roomHref({ slug: job.room, isPrivate: job.isPrivate })"><b>{{ job.isPrivate ? '🔒' : '🌍' }} {{ job.roomLabel }}</b></NuxtLink>
            <span>{{ bot.name }} {{ jobLine(job) }}.</span>
            <span v-if="job.brief" class="co-note">“{{ job.brief }}”</span>
            <button v-if="bot.mine && bot.approved" type="button" class="co-btn small" :disabled="busy" @click="tryNow(job)">Do it now</button>
          </article>
        </div>
      </template>
    </template>
  </CollectivePage>
</template>

<style scoped>
.bp-about { grid-template-columns: minmax(0, 13rem) minmax(0, 1fr); gap: 22px; }
.bp-face { border-radius: 20px; }
h2 { margin: 0; font-size: 1.1rem; }
blockquote { margin: 0; color: var(--ink); font-size: clamp(1.1rem, 2.1vw, 1.45rem); font-weight: 750; line-height: 1.4; overflow-wrap: anywhere; }
.bp-words { display: grid; align-content: center; gap: 8px; }
.bp-words p, .bp-text { margin: 0; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.bp-remove { justify-self: start; }
@media (max-width: 620px) { .bp-about { grid-template-columns: 6.5rem minmax(0, 1fr); gap: 14px; align-items: start; } blockquote { font-size: 1rem; } }
</style>
