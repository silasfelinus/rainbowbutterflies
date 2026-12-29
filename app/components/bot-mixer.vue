<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { BOT_KINDS, beliefsOf, type BotCraftDraft, type BotDraft, type BotMix, type BotOptions } from '~~/utils/collectiveContract'
import { nextInfluence } from '~~/utils/characterMix'
import { collectiveError, loadBotOptions } from '../composables/useCollective'

const emit = defineEmits<{ use: [draft: BotDraft] }>()
type Kind = typeof BOT_KINDS[number]['kind']
type Card = { key: string; label: string; value: string; loraCount?: number }
type Portrait = { url: string; name: string }
const options = ref<BotOptions | null>(null)
const portraits = ref<Portrait[]>([])
const indices = ref<Record<string, number>>({})
const kept = ref<string[]>([])
const error = ref('')

const mix = computed(() => options.value?.mix)
const identityMix = computed(() => mix.value?.TEXT)
const pick = <T,>(key: string, values: readonly T[] = []): T | undefined => values[indices.value[key] ?? 0]
const portrait = computed(() => pick('portrait', portraits.value)?.url ?? '')
const name = computed(() => [pick('first', identityMix.value?.names.first), pick('last', identityMix.value?.names.last)].filter(Boolean).join(' '))
const mind = computed(() => pick('mind', identityMix.value?.minds) ?? { education: '', philosophers: '', philosophies: '' })
const bio = computed(() => pick('life', identityMix.value?.lives) ?? '')

function cardsFor(kind: Kind, drawer: BotMix | undefined): Card[] {
  const craft = BOT_KINDS.find((entry) => entry.kind === kind)!
  const look = pick(kind + '-look', drawer?.looks)
  return [
    { key: kind + '-look', label: craft.style, value: look?.style ?? '', loraCount: look?.loras.length },
    { key: kind + '-inspirations', label: craft.craft + ' influences', value: pick(kind + '-inspirations', drawer?.inspirations) ?? '' },
    { key: kind + '-statement', label: craft.craft + ' statement', value: pick(kind + '-statement', drawer?.statements) ?? '' },
    ...(kind === 'TEXT' ? [{ key: 'role', label: 'In a conversation', value: pick('role', drawer?.roles) ?? '' }] : []),
    ...(kind === 'DIRECTOR' ? [{ key: 'music', label: 'Music', value: pick('music', drawer?.music) ?? '' }] : []),
  ].filter((card) => card.value)
}

const groups = computed(() => [
  { label: 'One character', cards: [
    { key: 'name', label: 'Name', value: name.value },
    { key: 'life', label: 'Life so far', value: bio.value },
    { key: 'mind', label: 'What shaped them', value: [beliefsOf(mind.value).map((belief) => belief.name).join(', '), mind.value.education, mind.value.philosophers ? 'Lives by ' + mind.value.philosophers : ''].filter(Boolean).join('. ') },
  ] as Card[] },
  ...BOT_KINDS.map(({ kind, craft }) => ({ label: craft, cards: cardsFor(kind, mix.value?.[kind]) })),
])

function rollIndex(key: string, size: number) {
  const now = indices.value[key] ?? 0
  indices.value[key] = size > 1 ? (now + 1 + Math.floor(Math.random() * (size - 1))) % size : 0
}

function roll(key: string) {
  const drawer = identityMix.value
  if (key === 'name') {
    rollIndex('first', drawer?.names.first.length ?? 0)
    rollIndex('last', drawer?.names.last.length ?? 0)
  } else if (key === 'portrait') rollIndex(key, portraits.value.length)
  else if (key === 'life') rollIndex(key, drawer?.lives.length ?? 0)
  else if (key === 'mind') rollIndex(key, drawer?.minds.length ?? 0)
  else if (key === 'role') rollIndex(key, drawer?.roles.length ?? 0)
  else if (key === 'music') rollIndex(key, mix.value?.DIRECTOR?.music.length ?? 0)
  else {
    const [kind, field] = key.split('-')
    const craft = kind ? mix.value?.[kind] : undefined
    if (field === 'inspirations') {
      const occupied = BOT_KINDS.flatMap(({ kind: other }) => {
        const index = indices.value[other + '-inspirations']
        const choice = index === undefined ? undefined : mix.value?.[other]?.inspirations[index]
        return other !== kind && choice ? [choice] : []
      })
      indices.value[key] = nextInfluence(craft?.inspirations ?? [], indices.value[key], occupied)
    } else rollIndex(key, (field === 'look' ? craft?.looks : craft?.statements)?.length ?? 0)
  }
}

function rollAll() {
  for (const key of ['portrait', 'name', 'life', 'mind', 'role', 'music',
    ...BOT_KINDS.flatMap(({ kind }) => ['look', 'statement', 'inspirations'].map((field) => kind + '-' + field))]) {
    if (!kept.value.includes(key)) roll(key)
  }
}

function keep(key: string) {
  kept.value = kept.value.includes(key) ? kept.value.filter((entry) => entry !== key) : [...kept.value, key]
}

function draftCraft(kind: Kind): BotCraftDraft {
  const drawer = mix.value?.[kind]
  const look = pick(kind + '-look', drawer?.looks)
  return {
    kind,
    inspirations: pick(kind + '-inspirations', drawer?.inspirations) ?? '',
    statement: pick(kind + '-statement', drawer?.statements) ?? '',
    style: look?.style ?? '',
    role: kind === 'TEXT' ? (pick('role', drawer?.roles) ?? '') : '',
    loras: look?.loras ?? [],
    checkpoints: look?.checkpoints ?? [],
  }
}

function use() {
  emit('use', {
    name: name.value,
    avatarImage: portrait.value || null,
    bio: bio.value,
    ...mind.value,
    crafts: BOT_KINDS.map(({ kind }) => draftCraft(kind)),
    film: { shots: 2, music: pick('music', mix.value?.DIRECTOR?.music) ?? '', videoLoras: [] },
  })
}

onMounted(async () => {
  try {
    const [loaded, faces] = await Promise.all([
      loadBotOptions(),
      $fetch<{ avatars?: Portrait[] }>('/api/agents/avatars').catch(() => ({ avatars: [] as Portrait[] })),
    ])
    options.value = loaded
    portraits.value = faces.avatars ?? []
    rollAll()
  } catch (cause) {
    error.value = collectiveError(cause, 'The mixer could not be loaded.')
  }
})
</script>

<template>
  <section class="mx" aria-label="Random mix">
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <template v-if="identityMix">
      <div class="mx-stage">
        <div class="co-card mx-face">
          <div :key="'face-' + (indices.portrait ?? 0)" class="mx-pop mx-portrait"><bot-portrait :name="name" kind="TEXT" :src="portrait" /></div>
          <strong :key="name" class="mx-pop mx-name">{{ name }}</strong>
          <div v-if="portraits.length" class="co-row mx-tools">
            <button type="button" class="co-btn small" aria-label="Another face" @click="roll('portrait')">🎲 Face</button>
            <button type="button" class="co-btn small" :class="{ primary: kept.includes('portrait') }" :aria-pressed="kept.includes('portrait')" aria-label="Keep this face" @click="keep('portrait')">{{ kept.includes('portrait') ? '🔒' : '🔓' }}</button>
          </div>
        </div>
        <div class="mx-groups">
          <section v-for="group in groups" :key="group.label" class="mx-group">
            <h2>{{ group.label }}</h2>
            <ul class="mx-slots">
              <li v-for="card in group.cards" :key="card.key" class="co-card mx-slot" :class="{ kept: kept.includes(card.key) }">
                <div class="mx-line">
                  <b>{{ card.label }}</b>
                  <span class="mx-tools">
                    <button type="button" class="co-btn small" :aria-label="'Another ' + card.label.toLowerCase()" @click="roll(card.key)">🎲</button>
                    <button type="button" class="co-btn small" :class="{ primary: kept.includes(card.key) }" :aria-pressed="kept.includes(card.key)" :aria-label="'Keep this ' + card.label.toLowerCase()" @click="keep(card.key)">{{ kept.includes(card.key) ? '🔒' : '🔓' }}</button>
                  </span>
                </div>
                <p :key="card.value" class="mx-pop">{{ card.value }}</p>
                <small v-if="card.loraCount" class="co-note">Comes with {{ card.loraCount }} {{ card.loraCount === 1 ? 'LoRA' : 'LoRAs' }} that suit it</small>
              </li>
            </ul>
          </section>
        </div>
      </div>
      <div class="co-row mx-foot">
        <button type="button" class="co-btn mx-roll" @click="rollAll">🎲 Roll again</button>
        <button type="button" class="co-btn primary" @click="use">Use this one →</button>
      </div>
    </template>
    <p v-else-if="!error" class="co-note" role="status">Shaking the drawers.</p>
  </section>
</template>

<style scoped>
.mx { display: grid; gap: 14px; min-width: 0; }
.mx-groups, .mx-group { display: grid; gap: 10px; min-width: 0; }
.mx-stage { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr); align-items: start; gap: 14px; }
.mx-face { justify-items: center; text-align: center; background:linear-gradient(160deg, #fff, var(--tint)); }
.mx-portrait { width: 100%; border-radius: 20px; }
.mx-name { font-size: 1.35rem; line-height: 1.1; overflow-wrap: anywhere; }
.mx-slots { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
.mx-slot { align-content: start; gap: 6px; padding: 12px 14px; border: 3px solid transparent; }
.mx-slot.kept { border-color: var(--accent); background: var(--tint); }
.mx-line { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mx-line b { color: var(--accent); font-size: 0.86rem; }
.mx-tools { display: flex; gap: 6px; justify-content: center; }
.mx-slot p { margin: 0; line-height: 1.45; overflow-wrap: anywhere; }
.mx-foot { position: sticky; bottom: 12px; justify-content: center; }
.mx-foot .co-btn { min-height: 54px; box-shadow:0 8px 22px rgba(150, 50, 90, 0.25); }
.mx-pop { animation: pop 0.28s ease-out; }
.mx-group h2 { margin: 0; font-size: 1.12rem; }
@keyframes pop { from { opacity: 0; transform: translateY(10px) scale(0.97); } }
@media (max-width: 720px) {
  .mx-stage { grid-template-columns: 1fr; }
  .mx-face { grid-template-columns: 96px 1fr; justify-items: start; text-align: left; }
  .mx-face .mx-tools { grid-column: 1 / -1; }
  .mx-foot { bottom: calc(84px + env(safe-area-inset-bottom)); }
}
@media (prefers-reduced-motion: reduce) { .mx-pop { animation: none; } }
</style>
