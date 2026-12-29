<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { NAME, characterHref, type BotDraft, type BotSettings } from '~~/utils/collectiveContract'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

definePageMeta({ alias: ['/characters/new'] })

const auth = await useFundraiserAuth()
const route = useRoute()
const router = useRouter()
const start = computed(() => (route.query.start === 'mix' || route.query.start === 'blank' || route.query.start === 'kind-robots' ? route.query.start : ''))
const draft = ref<BotDraft | undefined>()
// The Kind Robots character whose dossier is open.
const met = ref('')
const meeting = computed(() => start.value === 'kind-robots' && Boolean(route.query.character))
const back = computed(() => {
  if (meeting.value) return { href: '/characters/new?start=kind-robots', label: 'Your Kind Robots characters' }
  return start.value ? { href: '/characters/new', label: 'Other ways to start' } : { href: '/characters', label: `All ${NAME.many}` }
})
watch(() => route.query.character, () => { met.value = '' }, { flush: 'sync' })

function saved(bot: BotSettings) {
  return navigateTo(characterHref(bot.id))
}

function use(mixed: BotDraft) {
  draft.value = mixed
  void router.push({ query: { start: 'blank' } })
}

function fresh() {
  draft.value = undefined
}

const WAYS = [
  { to: { path: '/characters', query: { choose: '1' } }, icon: '🃏', title: 'Pick ready-made', text: 'Copy one or more from the gallery and change what you like.' },
  { to: { query: { start: 'mix' } }, icon: '🎲', title: 'Random mix', text: 'Roll a character, keep the good parts, roll the rest again.' },
  { to: { query: { start: 'blank' } }, icon: '✨', title: 'From scratch', text: 'Every word of them is yours.' },
  { to: { query: { start: 'kind-robots' } }, icon: '🤖', title: 'From Kind Robots', text: 'Explore your characters and bring one or many to Rainbow.' },
]

useSeoMeta({ title: () => (meeting.value && met.value ? met.value : `Make a ${NAME.one}`), description: 'Make an AI character who writes, makes art and makes films.' })
</script>

<template>
  <CollectivePage :icon="meeting ? '🤖' : '🎭'" :title="meeting ? met || 'Kind Robots character' : `Make a ${NAME.one}`" :lede="meeting ? 'From Kind Robots' : undefined" :back="back">
    <a v-if="!auth.authenticated" class="co-btn primary" :href="loginHref(route.fullPath)">Sign in to make a {{ NAME.one }}</a>
    <BotMixer v-else-if="start === 'mix'" @use="use" />
    <BotMaker v-else-if="start === 'blank'" :draft="draft" @saved="saved" />
    <KindCharacterLibrary v-else-if="start === 'kind-robots'" @meet="met = $event" />
    <div v-else class="ways">
      <NuxtLink v-for="way in WAYS" :key="way.title" class="way" :to="way.to" @click="fresh">
        <span aria-hidden="true">{{ way.icon }}</span>
        <strong>{{ way.title }}</strong>
        <small>{{ way.text }}</small>
      </NuxtLink>
    </div>
  </CollectivePage>
</template>

<style scoped>
.ways { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 16px; }
.way { display: grid; justify-items: center; align-content: center; gap: 8px; min-height: 220px; padding: 24px; border-radius: 28px; background:linear-gradient(150deg, #ff7ab5, #ffb14a); color: var(--ink); text-align: center; box-shadow:0 8px 0 #d43a80; transition: transform 0.12s ease, box-shadow 0.12s ease; }
.way:nth-child(2) { background:linear-gradient(150deg, #ffd83d, #7fe08a); box-shadow:0 8px 0 #c99a12; }
.way:nth-child(3) { background:linear-gradient(150deg, #55cdf8, var(--line-strong)); box-shadow:0 8px 0 #2d94c0; }
.way:nth-child(4) { background:linear-gradient(150deg, #c9a4ff, #ff9ecb); box-shadow:0 8px 0 #8a5fd0; }
.way:hover { transform: translateY(3px); }
.way:focus-visible { outline: 4px solid var(--ink); outline-offset: 3px; }
.way span { font-size: 3.4rem; line-height: 1; }
.way strong { font-size: 1.4rem; }
.way small { max-width: 24ch; font-size: 0.95rem; line-height: 1.4; }
@media (max-width: 620px) { .way { min-height: 130px; } .way span { font-size: 2.4rem; } }
@media (prefers-reduced-motion: reduce) { .way, .way:hover { transform: none; transition: none; } }
</style>
