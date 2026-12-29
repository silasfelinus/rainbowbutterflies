<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { loginHref, useFundraiserAuth } from '../composables/useFundraisers'
import { characterHref } from '~~/utils/collectiveContract'
import { kindCharacterPortraits, type KindCharacterCard, type KindCharacterImport, type KindCharacterPage } from '~~/utils/kindCharacterGallery'

const emit = defineEmits<{ meet: [name: string] }>()
const auth = await useFundraiserAuth()
const route = useRoute()
const account = computed(() => auth.value.authenticated ? auth.value.user.id : null)
const verified = ref<number | null>(null)
const checking = ref(true)
const identityError = ref(false)
let identityRequest: AbortController | undefined
// A second look at who is signed in, on every return to this window, leaves
// what is on screen alone until the answer is somebody else.
const canBrowse = computed(() => !identityError.value && verified.value !== null && account.value === verified.value)

const cards = ref<KindCharacterCard[]>([])
const selected = ref(new Map<number, KindCharacterCard>())
const search = ref('')
const query = ref('')
const next = ref<string | null>(null)
const loaded = ref(false)
const loading = ref(false)
const importing = ref(false)
const error = ref('')
const receipt = ref<KindCharacterImport | null>(null)
const failedPortraits = ref(new Set<string>())
const marker = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)
// The character whose dossier is open has its own address, so Back works.
const openId = computed(() => {
  const id = String(route.query.character ?? '')
  return /^[1-9]\d{0,9}$/.test(id) ? Number(id) : null
})
const cardLink = (id: number) => list.value?.querySelector<HTMLElement>(`[data-character="${id}"]`)
let left: { id: number; top: number } | null = null
const revealsPublic = computed(() => [...selected.value.values()].some((card) => card.isPublic))
let observer: IntersectionObserver | undefined
let request: AbortController | undefined

function portraitFor(card: KindCharacterCard) {
  return kindCharacterPortraits(card).find((src) => !failedPortraits.value.has(card.id + ':' + src))
}

function failPortrait(card: KindCharacterCard, event: Event) {
  const src = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (src) failedPortraits.value.add(card.id + ':' + src)
}

function choose(card: KindCharacterCard) {
  const options = new Map(selected.value)
  if (options.has(card.id)) options.delete(card.id)
  else if (options.size < 60) options.set(card.id, card)
  selected.value = options
}

async function load() {
  if (!canBrowse.value || loading.value || (loaded.value && !next.value)) return
  const controller = new AbortController()
  request = controller
  loading.value = true
  error.value = ''
  try {
    const result = await $fetch<KindCharacterPage>('/api/character-library', {
      query: { q: query.value || undefined, cursor: next.value ?? undefined },
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    const known = new Set(cards.value.map((card) => card.id))
    cards.value = [...cards.value, ...result.items.filter((card) => !known.has(card.id))]
    next.value = result.nextCursor
    loaded.value = true
  } catch (cause) {
    if (!controller.signal.aborted) {
      const status = (cause as { statusCode?: number }).statusCode
      if (status === 401 || status === 403) {
        identityRequest?.abort()
        signedOut()
      }
      else error.value = 'Could not load your Kind Robots characters. Try again.'
    }
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

function clearGallery() {
  request?.abort()
  cards.value = []
  selected.value = new Map()
  failedPortraits.value.clear()
  search.value = ''
  query.value = ''
  next.value = null
  loaded.value = false
  loading.value = false
  importing.value = false
  receipt.value = null
  error.value = ''
}

function signedOut() {
  clearGallery()
  verified.value = null
  auth.value = { authenticated: false, user: null, expiresAt: null }
}

async function verifyIdentity() {
  identityRequest?.abort()
  const controller = new AbortController()
  identityRequest = controller
  checking.value = true
  identityError.value = false
  try {
    const fresh = await $fetch<typeof auth.value>('/api/auth/me', { signal: controller.signal, cache: 'no-store' })
    if (controller.signal.aborted) return
    if (fresh.authenticated && Number.isSafeInteger(fresh.user?.id)) {
      if (verified.value !== fresh.user.id) clearGallery()
      verified.value = fresh.user.id
      auth.value = fresh
    } else signedOut()
  } catch {
    if (!controller.signal.aborted) {
      clearGallery()
      verified.value = null
      identityError.value = true
    }
  } finally {
    if (!controller.signal.aborted) {
      checking.value = false
      if (canBrowse.value && !loaded.value) void load()
    }
  }
}

function refreshIfVisible() {
  if (document.visibilityState === 'visible') void verifyIdentity()
}

function onRestore(event: PageTransitionEvent) {
  if (event.persisted) refreshIfVisible()
}

watch(account, (id) => {
  if (id === verified.value) return
  identityRequest?.abort()
  clearGallery()
  verified.value = null
  if (id !== null) void verifyIdentity()
  else checking.value = false
}, { flush: 'sync' })

// The gallery stays behind an open dossier, and closing it puts the cards back
// where they were on the screen. It measures before the page's heading changes.
watch(openId, async (id, before) => {
  if (id && !before) {
    left = list.value ? { id, top: list.value.getBoundingClientRect().top } : null
    await nextTick()
    window.scrollTo({ top: 0, behavior: 'instant' })
  } else if (!id && left) {
    const { id: read, top } = left
    left = null
    await nextTick()
    if (list.value) window.scrollBy({ top: list.value.getBoundingClientRect().top - top, behavior: 'instant' })
    cardLink(read)?.focus({ preventScroll: true })
  }
}, { flush: 'sync' })

function runSearch() {
  request?.abort()
  loading.value = false
  loaded.value = false
  cards.value = []
  failedPortraits.value.clear()
  next.value = null
  query.value = search.value.trim()
  void load()
}

/** What was brought over leaves the ticks and shows as being here. */
function settle(result: KindCharacterImport) {
  const joined = new Map(result.joined.map((bot) => [bot.characterId, bot.id]))
  cards.value = cards.value.map((card) => ({ ...card, botId: joined.get(card.id) ?? card.botId }))
  const remaining = new Map(selected.value)
  for (const id of joined.keys()) if (id != null) remaining.delete(id)
  selected.value = remaining
}

async function bringOver() {
  if (!canBrowse.value || importing.value || !selected.value.size) return
  const owner = verified.value
  importing.value = true
  error.value = ''
  receipt.value = null
  try {
    const result = await $fetch<KindCharacterImport>('/api/character-library', {
      method: 'POST',
      body: { ids: [...selected.value.keys()] },
    })
    if (verified.value !== owner) return
    receipt.value = result
    settle(result)
  } catch {
    if (verified.value === owner) error.value = 'Could not confirm the import. Refresh the gallery before trying again.'
  } finally {
    if (verified.value === owner) importing.value = false
  }
}

onMounted(() => {
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting) && loaded.value && next.value && !error.value) void load()
    }, { rootMargin: '280px' })
  }
  window.addEventListener('focus', refreshIfVisible)
  window.addEventListener('pageshow', onRestore)
  document.addEventListener('visibilitychange', refreshIfVisible)
  void verifyIdentity()
})
watch(marker, (value, older) => {
  if (older) observer?.unobserve(older)
  if (value) observer?.observe(value)
}, { flush: 'post' })
onBeforeUnmount(() => {
  observer?.disconnect()
  verified.value = null
  identityRequest?.abort()
  request?.abort()
  window.removeEventListener('focus', refreshIfVisible)
  window.removeEventListener('pageshow', onRestore)
  document.removeEventListener('visibilitychange', refreshIfVisible)
})
</script>

<template>
  <KindCharacterDossier v-if="openId && canBrowse" :id="openId" :key="`${verified}:${openId}`" :card="cards.find((card) => card.id === openId)" @meet="emit('meet', $event)" @joined="settle" @signed-out="signedOut" />
  <section v-show="!openId || !canBrowse" class="kr-library" aria-labelledby="kr-library-title">
    <header>
      <h2 id="kr-library-title">Your Kind Robots characters</h2>
      <p>Open a card to read their dossier, or tick several and bring them over together.</p>
    </header>
    <p v-if="checking && !canBrowse" role="status">Checking your sign-in.</p>
    <div v-else-if="identityError" class="co-state">
      <p role="alert">Could not verify your sign-in.</p>
      <button type="button" class="co-btn" @click="verifyIdentity">Try again</button>
    </div>
    <a v-else-if="!canBrowse" class="co-btn" :href="loginHref('/characters/new?start=kind-robots')">Sign in to browse your characters</a>
    <template v-else>
    <form class="co-row" role="search" aria-label="Search your characters" @submit.prevent="runSearch">
      <label for="kr-character-search" class="sr-only">Search by name, species, or role</label>
      <input id="kr-character-search" v-model="search" maxlength="80" placeholder="Name, species, or role" type="search" />
      <button class="co-btn" type="submit">Search</button>
      <button v-if="query" class="co-btn" type="button" @click="search = ''; runSearch()">Clear</button>
    </form>
    <div v-if="selected.size" class="import-bar">
      <div>
        <strong>{{ selected.size }} selected</strong>
        <p>{{ revealsPublic ? 'Public characters stay public; private ones stay private.' : 'These characters stay private.' }} No jobs are started.</p>
      </div>
      <button class="co-btn primary" type="button" :disabled="importing" @click="bringOver">{{ importing ? 'Bringing over…' : 'Bring selected to Rainbow' }}</button>
      <button class="co-btn" type="button" :disabled="importing" @click="selected = new Map()">Clear selection</button>
    </div>
    <div v-if="receipt" class="import-result" role="status">
      <p v-if="receipt.joined.length"><strong>{{ receipt.joined.length }} now on Rainbow.</strong></p>
      <ul v-if="receipt.joined.length">
        <li v-for="bot in receipt.joined" :key="bot.id"><NuxtLink :to="characterHref(bot.id)">{{ bot.name }}</NuxtLink></li>
      </ul>
      <ul v-if="receipt.skipped.length">
        <li v-for="(bot, index) in receipt.skipped" :key="index">{{ bot.name }}: {{ bot.reason }}</li>
      </ul>
    </div>
    <div v-if="cards.length" ref="list" class="kr-cards">
      <article v-for="card in cards" :key="card.id" class="kr-card">
        <div class="kr-portrait">
          <img v-if="portraitFor(card)" :src="portraitFor(card)" :key="portraitFor(card)" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" @error="failPortrait(card, $event)" />
          <span v-else aria-hidden="true">{{ card.icon && card.icon.length <= 12 ? card.icon : '🤖' }}</span>
        </div>
        <div class="kr-card-info">
          <h3><NuxtLink class="kr-open" :to="{ query: { start: 'kind-robots', character: card.id } }" :data-character="card.id">{{ card.name }}</NuxtLink></h3>
          <p v-if="card.title || card.species || card.role">{{ [card.title, card.species, card.role].filter(Boolean).join(' · ') }}</p>
          <p v-if="card.bio">{{ card.bio }}</p>
          <div class="co-row">
            <span class="co-pill">{{ card.isPublic ? 'Public' : 'Private' }}</span>
            <span v-if="card.isMature" class="co-pill">Mature</span>
          </div>
          <NuxtLink v-if="card.botId" class="co-btn kr-over" :to="characterHref(card.botId)">View on Rainbow</NuxtLink>
          <label v-else class="pick kr-over">
            <input type="checkbox" :checked="selected.has(card.id)" :disabled="importing || (!selected.has(card.id) && selected.size >= 60)" :aria-label="'Select ' + card.name" @change="choose(card)" />
            Select to bring over
          </label>
        </div>
      </article>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="loaded && !cards.length">{{ query ? 'No characters match that search.' : 'There are no eligible characters on this account yet.' }}</p>
    <p v-if="loading" role="status">Loading characters…</p>
    <div v-else-if="next || (error && !loaded)" ref="marker" class="next">
      <button class="co-btn" type="button" @click="load">{{ error ? 'Try again' : 'Load more characters' }}</button>
    </div>
    </template>
  </section>
</template>

<style scoped>
.kr-library { display: grid; gap: 1rem; }
.kr-library h2, .kr-library h3, .kr-library p { margin: 0; }
.kr-library header p { margin-top: .35rem; }
.kr-library form { flex-wrap: wrap; }
.kr-library form input { flex: 1 1 12rem; border: 2px solid #dbb6d4; border-radius: .8rem; padding: .65rem; min-width: 0; }
.kr-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem; }
.kr-card { position: relative; display: flex; flex-direction: column; overflow: hidden; border: 1px solid #f4d0e4; background: #fff; border-radius: 1.15rem; }
.kr-card { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.kr-card:has(.kr-open:hover) { transform: translateY(-4px); box-shadow: 0 14px 28px rgba(43, 18, 48, 0.18); }
.kr-card:has(.kr-open:focus-visible) { outline: 4px solid var(--ink); outline-offset: 3px; }
/* The whole card opens the dossier; the tick and the button lie on top. */
.kr-open { color: inherit; text-decoration: none; outline: none; }
.kr-open::after { content: ''; position: absolute; inset: 0; z-index: 1; }
.kr-over { position: relative; z-index: 2; }
.kr-portrait { height: 11rem; display: grid; place-items: center; background: linear-gradient(145deg, #f0dcff, #ffd6e9); font-size: 3rem; }
.kr-portrait img { width: 100%; height: 11rem; object-fit: cover; }
.kr-card-info { display: grid; gap: .55rem; padding: .85rem; }
.kr-card-info p { overflow-wrap: anywhere; }
.pick { display: flex; align-items: center; gap: .55rem; min-height: 44px; cursor: pointer; }
.pick input { width: 1.18rem; height: 1.18rem; accent-color: #c81766; }
.import-bar { position: sticky; top: 0; z-index: 3; display: flex; flex-wrap: wrap; align-items: center; gap: .55rem; padding: .8rem; background: #fff5fa; border: 1px solid #f0cade; border-radius: 1rem; }
.import-bar > div { flex: 1 1 12rem; }
.import-result { background: #f6f0ff; padding: .8rem; border-radius: 1rem; }
.next { text-align: center; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .kr-card, .kr-card:has(.kr-open:hover) { transform: none; transition: none; } }
</style>
