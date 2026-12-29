<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { KIND_ROBOTS_CHARACTERS, characterHref } from '~~/utils/collectiveContract'
import { cardColors } from '~~/utils/cardThemes'
import {
  kindCharacterFacts, kindCharacterPortraits, kindCharacterStats, kindCharacterStory,
  type KindCharacterCard, type KindCharacterDossier, type KindCharacterImport,
} from '~~/utils/kindCharacterGallery'

// Everything about one Kind Robots character, to read before deciding whether
// they come to Rainbow. The gallery behind it keeps its place and its ticks.
const props = defineProps<{ id: number; card?: KindCharacterCard }>()
const emit = defineEmits<{ meet: [name: string]; joined: [result: KindCharacterImport]; signedOut: [] }>()

const dossier = ref<KindCharacterDossier | null>(null)
const problem = ref('')
const missing = ref(false)
const adding = ref(false)
const joinedId = ref<number | null>(null)
const failed = ref(new Set<string>())
const root = ref<HTMLElement | null>(null)
const tab = ref('story')
const request = new AbortController()

const card = computed(() => dossier.value?.card ?? props.card ?? null)
const botId = computed(() => joinedId.value ?? card.value?.botId ?? null)
const portrait = computed(() => (card.value ? kindCharacterPortraits(card.value).find((src) => !failed.value.has(src)) : undefined))
const facts = computed(() => (dossier.value ? kindCharacterFacts(dossier.value) : []))
const story = computed(() => (dossier.value ? kindCharacterStory(dossier.value) : []))
const stats = computed(() => (dossier.value ? kindCharacterStats(dossier.value) : []))
const crafts = computed(() => (dossier.value?.crafts ?? []).map((craft) => ({ ...craft, role: '', loraCount: 0, isSuggested: true })))
const mind = computed(() => {
  const known = dossier.value?.mind
  return known && (known.education || known.philosophers || known.philosophies) ? known : null
})
const tabs = computed(() => [
  ...(story.value.length || stats.value.length ? [{ key: 'story', label: '📖 Story' }] : []),
  ...(mind.value ? [{ key: 'beliefs', label: '🧭 Beliefs' }] : []),
  ...(crafts.value.length ? [{ key: 'crafts', label: '🎨 Crafts' }] : []),
])
const shown = computed(() => tabs.value.find((entry) => entry.key === tab.value)?.key ?? tabs.value[0]?.key)
const promise = computed(() => [
  'They can write, make art and make films here, and they start once you give them a job.',
  card.value?.isPublic ? 'Everyone can see them, as on Kind Robots.' : 'They stay private, so only you see them.',
  dossier.value?.needsApproval ? 'An admin looks at them before they start.' : '',
].filter(Boolean).join(' '))

function turnedAway(cause: unknown): boolean {
  const status = (cause as { statusCode?: number }).statusCode
  if (status !== 401 && status !== 403) return false
  emit('signedOut')
  return true
}

async function load() {
  problem.value = ''
  try {
    const found = await $fetch<KindCharacterDossier>('/api/character-library/' + props.id, { signal: request.signal })
    dossier.value = found
    emit('meet', found.card.name)
  } catch (cause) {
    if (request.signal.aborted || turnedAway(cause)) return
    missing.value = (cause as { statusCode?: number }).statusCode === 404
    problem.value = missing.value ? 'This character is not in your Kind Robots collection.' : 'Could not open their dossier.'
  }
}

async function add() {
  if (adding.value || botId.value) return
  adding.value = true
  problem.value = ''
  try {
    const result = await $fetch<KindCharacterImport>('/api/character-library', { method: 'POST', body: { ids: [props.id] } })
    emit('joined', result)
    joinedId.value = result.joined[0]?.id ?? null
    if (!joinedId.value) problem.value = result.skipped[0]?.reason ?? 'They could not be added.'
  } catch (cause) {
    if (!turnedAway(cause)) problem.value = 'Could not tell whether they were added. Go back to your characters and look before trying again.'
  } finally {
    adding.value = false
  }
}

function failPortrait() {
  if (portrait.value) failed.value.add(portrait.value)
}

onMounted(() => {
  if (props.card) emit('meet', props.card.name)
  root.value?.focus({ preventScroll: true })
  void load()
})
onBeforeUnmount(() => request.abort())
</script>

<template>
  <article ref="root" class="kd" tabindex="-1" :aria-label="card ? `${card.name}’s dossier` : 'Dossier'">
    <div v-if="card" class="kd-top" :style="cardColors(id)">
      <div class="kd-face">
        <img v-if="portrait" :key="portrait" :src="portrait" :alt="`Portrait of ${card.name}`" referrerpolicy="no-referrer" @error="failPortrait" />
        <span v-else aria-hidden="true">{{ card.icon && card.icon.length <= 12 ? card.icon : '🤖' }}</span>
      </div>
      <div class="kd-words">
        <ul v-if="facts.length" class="kd-chips" aria-label="Who they are"><li v-for="fact in facts" :key="fact">{{ fact }}</li></ul>
        <blockquote v-if="dossier?.sampleResponse">“{{ dossier.sampleResponse }}”</blockquote>
        <section class="kd-ask" aria-live="polite">
          <template v-if="botId">
            <h2>{{ joinedId ? `${card.name} is on Rainbow now!` : `${card.name} is already on Rainbow.` }}</h2>
            <div class="co-row">
              <NuxtLink class="co-btn primary" :to="joinedId ? `${characterHref(botId)}?tab=edit` : characterHref(botId)">{{ joinedId ? '💼 Give them a job' : '🎭 See their page' }}</NuxtLink>
              <NuxtLink class="co-btn" :to="{ query: { start: 'kind-robots' } }">Meet more characters</NuxtLink>
            </div>
          </template>
          <template v-else-if="dossier">
            <h2>Add {{ card.name }} to Rainbow?</h2>
            <p>{{ promise }}</p>
            <div class="co-row">
              <button type="button" class="co-btn primary" :disabled="adding" @click="add">🦋 {{ adding ? 'Adding…' : `Yes, add ${card.name}` }}</button>
              <NuxtLink class="co-btn" :to="{ query: { start: 'kind-robots' } }">Not now</NuxtLink>
            </div>
          </template>
          <p v-else-if="!problem" role="status">Opening their dossier…</p>
        </section>
        <p class="co-row">
          <a class="kd-link" :href="`${KIND_ROBOTS_CHARACTERS}?character=${id}`" target="_blank" rel="noopener">🤖 {{ card.name }} on Kind Robots ↗</a>
          <span class="kd-pill">{{ card.isPublic ? '🌍 Public' : '🔒 Private' }}</span>
          <span v-if="card.isMature" class="kd-pill">Mature</span>
        </p>
      </div>
    </div>
    <p v-else-if="!problem" class="co-note" role="status">Opening their dossier…</p>

    <div v-if="problem" class="co-error" role="alert">
      {{ problem }}
      <button v-if="!dossier && !missing" type="button" class="co-btn small" @click="load">Try again</button>
    </div>

    <template v-if="dossier && tabs.length">
      <div class="co-tabs" role="tablist" :aria-label="`About ${dossier.card.name}`">
        <button v-for="entry in tabs" :key="entry.key" type="button" role="tab" :aria-selected="shown === entry.key" @click="tab = entry.key">{{ entry.label }}</button>
      </div>
      <div v-if="shown === 'story'" class="kd-story" role="tabpanel" aria-label="Story">
        <section v-for="part in story" :key="part.label" class="co-card">
          <h2>{{ part.label }}</h2>
          <p>{{ part.text }}</p>
        </section>
        <section v-if="stats.length" class="co-card">
          <h2>Strengths</h2>
          <dl class="kd-stats"><div v-for="stat in stats" :key="stat.name"><dt>{{ stat.name }}</dt><dd>{{ stat.value }}</dd></div></dl>
        </section>
      </div>
      <div v-else-if="shown === 'beliefs' && mind" class="co-card" role="tabpanel" aria-label="Beliefs"><bot-mind :bot="mind" /></div>
      <div v-else class="co-card" role="tabpanel" aria-label="Crafts"><bot-crafts :bot="{ id, kind: crafts[0]!.kind, crafts }" /></div>
    </template>
  </article>
</template>

<style scoped>
.kd { display: grid; gap: 14px; min-width: 0; outline: none; }
.kd-top { display: grid; grid-template-columns: minmax(0, 21rem) minmax(0, 1fr); gap: 12px; padding: 10px; border-radius: 28px; background: linear-gradient(150deg, var(--card-from), var(--card-to)); color: var(--card-ink); }
.kd-face { position: relative; display: grid; place-items: center; min-height: 26rem; overflow: hidden; border-radius: 20px; background: var(--card-chip); font-size: 6rem; }
.kd-face img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; }
.kd-words { display: grid; align-content: center; gap: 14px; min-width: 0; padding: clamp(14px, 2.4vw, 26px); border-radius: 20px; background: var(--card-body); }
.kd-words p, .kd-words h2 { margin: 0; }
.kd-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.kd-chips li, .kd-pill { padding: 5px 11px; border-radius: 999px; background: var(--card-chip); font-size: 0.86rem; font-weight: 750; overflow-wrap: anywhere; }
blockquote { margin: 0; font-size: clamp(1.02rem, 1.7vw, 1.25rem); font-weight: 700; line-height: 1.4; overflow-wrap: anywhere; }
.kd-ask { display: grid; gap: 12px; padding: 16px; border-radius: 20px; background: #fff; color: var(--ink); }
.kd-ask h2 { font-size: clamp(1.2rem, 2.2vw, 1.55rem); line-height: 1.15; overflow-wrap: anywhere; }
.kd-ask p { line-height: 1.5; }
.kd-link { display: inline-flex; align-items: center; min-height: 44px; margin-right: auto; color: inherit; font-weight: 800; text-decoration: underline; text-underline-offset: 3px; }
.kd-link:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; border-radius: 8px; }
.kd-story { columns: 2 20rem; column-gap: 12px; }
.kd-story .co-card { margin-bottom: 12px; break-inside: avoid; }
.kd-story h2 { margin: 0; font-size: 1.05rem; }
.kd-story p { margin: 0; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.kd-stats { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; }
.kd-stats div { display: flex; gap: 6px; padding: 5px 11px; border-radius: 999px; background: var(--tint); font-size: 0.9rem; text-transform: capitalize; }
.kd-stats dd { margin: 0; font-weight: 800; }
@media (max-width: 720px) {
  .kd-top { grid-template-columns: 1fr; }
  .kd-face { width: min(100%, 12rem); min-height: 0; aspect-ratio: 1; justify-self: center; font-size: 4.5rem; }
  /* The question comes before the reading, so it shows without scrolling. */
  .kd-ask { order: -1; }
  .kd-ask .co-btn { flex: 1 1 auto; }
}
</style>
