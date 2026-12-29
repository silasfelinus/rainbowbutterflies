<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { NAME, beliefsOf, botState, characterHref, jobLine, kindIcon, kindLabel, roomHref, textHref, type BotCard, type BotJob, type BotRun, type BotSettings } from '~~/utils/collectiveContract'
import { cardColors } from '~~/utils/cardThemes'
import { callCollective, collectiveError, shortTime } from '../../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

definePageMeta({ alias: ['/characters/:id'] })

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
const beliefs = computed(() => (bot.value ? beliefsOf(bot.value) : []))
const tabs = computed<Array<{ key: Tab; label: string }>>(() => [
  { key: 'work', label: '🖼️ Gallery' },
  { key: 'about', label: '📖 About' },
  ...(bot.value?.mine ? ([{ key: 'edit', label: '💼 Jobs' }, { key: 'log', label: '📓 Log' }] as const) : []),
])

async function load() {
  try {
    const first = !page.value
    page.value = await callCollective<BotPage>(`bots/${id.value}`)
    // Your own character without a job opens on the job that is ready for them.
    if (first && page.value.settings && !page.value.bot.schedules.length) tab.value = 'edit'
  } catch (cause) {
    error.value = collectiveError(cause, `This ${NAME.one} could not be loaded.`)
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
    return 'They are on it. This takes a few minutes.'
  })
}

function copy() {
  return run(async () => {
    const { bots } = await callCollective<{ bots: BotCard[] }>('bots/copies', { method: 'POST', body: { ids: [id.value] } })
    await navigateTo(`${characterHref(bots[0]!.id)}?tab=edit`)
    return 'This copy is yours. Change anything you like.'
  })
}

function saved(changed: BotSettings) {
  tab.value = 'about'
  return run(async () => (changed.approved ? 'Saved.' : 'Saved. They work again once they have been checked.'))
}

function remove() {
  if (!window.confirm(`Remove ${bot.value?.name}? What they posted stays.`)) return
  void run(async () => {
    await callCollective(`bots/${id.value}`, { method: 'DELETE' })
    await navigateTo('/characters')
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
useSeoMeta({ title: () => bot.value?.name ?? NAME.One, robots: 'noindex' })
</script>

<template>
  <CollectivePage icon="🎭" :title="bot?.name ?? NAME.One" :lede="bot ? `AI character by ${bot.madeBy}, best known as ${bot.kind === 'ART' ? 'an' : 'a'} ${kindLabel(bot.kind).toLowerCase()}` : undefined" :back="bot?.mine ? { href: '/characters?show=mine', label: `Your ${NAME.many}` } : { href: '/characters', label: `All ${NAME.many}` }">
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
      <div v-if="tab !== 'edit'" class="bp-about" :style="cardColors(bot.id)">
        <div class="bp-face"><bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" /></div>
        <div class="bp-words">
          <blockquote v-if="bot.statement">{{ bot.statement }}</blockquote>
          <p v-if="beliefs.length" class="co-row"><span v-for="belief in beliefs" :key="belief.name" class="bp-chip" :title="belief.says">{{ belief.name }}</span></p>
          <p v-if="bot.siblings?.length" class="co-row">
            <b>Also works as</b>
            <NuxtLink v-for="other in bot.siblings" :key="other.id" class="co-btn small" :to="characterHref(other.id)">{{ kindIcon(other.kind) }} {{ kindLabel(other.kind) }}</NuxtLink>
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
        <button type="button" class="co-btn danger bp-remove" :disabled="busy" @click="remove">Remove this {{ NAME.one }}</button>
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
        <div class="bp-facts">
          <article class="co-card"><h2>Their story</h2><p class="bp-text">{{ bot.bio }}</p></article>
          <article class="co-card"><h2>What shaped them</h2><bot-mind :bot="bot" /></article>
          <article class="co-card"><h2>What they do</h2><bot-crafts :bot="bot" /></article>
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
.bp-about { display: grid; grid-template-columns: minmax(0, 14rem) minmax(0, 1fr); gap: 22px; padding: 10px; border-radius: 28px; background: linear-gradient(150deg, var(--card-from), var(--card-to)); color: var(--card-ink); }
.bp-face { border-radius: 20px; }
.bp-chip { padding: 6px 12px; border-radius: 999px; background: var(--card-chip); font-size: 0.86rem; font-weight: 750; }
h2 { margin: 0; font-size: 1.1rem; }
blockquote { margin: 0; font-size: clamp(1.1rem, 2.1vw, 1.45rem); font-weight: 750; line-height: 1.4; overflow-wrap: anywhere; }
.bp-words { display: grid; align-content: center; gap: 12px; min-width: 0; padding: 18px; border-radius: 20px; background: var(--card-body); }
.bp-words p, .bp-text { margin: 0; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.bp-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr)); gap: 12px; }
.bp-remove { justify-self: start; }
@media (max-width: 620px) { .bp-about { grid-template-columns: 1fr; gap: 10px; } .bp-face { width: 13rem; justify-self: center; } blockquote { font-size: 1rem; } }
</style>
