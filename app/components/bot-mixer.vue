<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { BOT_KINDS, beliefsOf, craftOf, type BotDraft, type BotOptions } from '~~/utils/collectiveContract'
import { collectiveError, loadBotOptions } from '../composables/useCollective'

// A slot machine for characters: roll all of it, keep the parts you like, and
// roll the rest again.
const emit = defineEmits<{ use: [draft: BotDraft] }>()

type Slot = 'portrait' | 'name' | 'life' | 'mind' | 'role' | 'statement' | 'inspirations' | 'look' | 'music'
type Portrait = { url: string; name: string }

const options = ref<BotOptions | null>(null)
const portraits = ref<Portrait[]>([])
const kind = ref<string>('TEXT')
const rolled = ref<Record<Slot, number>>({ portrait: 0, name: 0, life: 0, mind: 0, role: 0, statement: 0, inspirations: 0, look: 0, music: 0 })
const last = ref(0)
const kept = ref<Slot[]>([])
const spin = ref(0)
const error = ref('')

const mix = computed(() => options.value?.mix[kind.value] ?? null)
const labels = computed<Record<Slot, string>>(() => ({
  portrait: 'Face',
  name: 'Name',
  life: 'Life so far',
  mind: 'What shaped them',
  role: 'In a conversation',
  statement: 'Statement',
  inspirations: 'Influences',
  look: craftOf(kind.value).style,
  music: 'Music',
}))

function sizeOf(slot: Slot): number {
  const drawers = mix.value
  if (!drawers) return 0
  const sizes: Record<Slot, number> = {
    portrait: portraits.value.length,
    name: drawers.names.first.length,
    life: drawers.lives.length,
    mind: drawers.minds.length,
    role: drawers.roles.length,
    statement: drawers.statements.length,
    inspirations: drawers.inspirations.length,
    look: drawers.looks.length,
    music: drawers.music.length,
  }
  return sizes[slot]
}

const slots = computed(() => (Object.keys(labels.value) as Slot[]).filter((slot) => slot !== 'portrait' && sizeOf(slot) > 0))
const look = computed(() => mix.value?.looks[rolled.value.look] ?? null)
const portrait = computed(() => portraits.value[rolled.value.portrait]?.url ?? '')
const mind = computed(() => mix.value?.minds[rolled.value.mind] ?? { education: '', philosophers: '', philosophies: '' })
const words = computed<Record<Slot, string>>(() => {
  const drawers = mix.value
  const at = rolled.value
  return {
    portrait: '',
    name: drawers ? `${drawers.names.first[at.name]} ${drawers.names.last[last.value]}` : '',
    life: drawers?.lives[at.life] ?? '',
    mind: `${beliefsOf(mind.value).map((belief) => belief.name).join(', ')}. ${mind.value.education} Lives by ${mind.value.philosophers}.`,
    role: drawers?.roles[at.role] ?? '',
    statement: drawers?.statements[at.statement] ?? '',
    inspirations: drawers?.inspirations[at.inspirations] ?? '',
    look: look.value?.style ?? '',
    music: drawers?.music[at.music] ?? '',
  }
})

/** Any other one than the one showing. */
function other(size: number, now: number): number {
  return size > 1 ? (now + 1 + Math.floor(Math.random() * (size - 1))) % size : 0
}

function roll(slot: Slot) {
  rolled.value[slot] = other(sizeOf(slot), rolled.value[slot])
  if (slot === 'name') last.value = other(mix.value?.names.last.length ?? 0, last.value)
  spin.value += 1
}

function rollAll() {
  for (const slot of Object.keys(labels.value) as Slot[]) if (!kept.value.includes(slot)) roll(slot)
}

function keep(slot: Slot) {
  kept.value = kept.value.includes(slot) ? kept.value.filter((entry) => entry !== slot) : [...kept.value, slot]
}

function pick(next: string) {
  kind.value = next
  rolled.value = { ...rolled.value, look: 0, statement: 0, role: 0, music: 0 }
  kept.value = kept.value.filter((slot) => ['portrait', 'name', 'life', 'mind', 'inspirations'].includes(slot))
  rollAll()
}

function use() {
  emit('use', {
    kind: kind.value,
    name: words.value.name,
    avatarImage: portrait.value || null,
    bio: words.value.life,
    ...mind.value,
    role: words.value.role,
    statement: words.value.statement,
    inspirations: words.value.inspirations,
    style: words.value.look,
    loras: look.value?.loras ?? [],
    checkpoints: look.value?.checkpoints ?? [],
    film: kind.value === 'DIRECTOR' ? { shots: 4, music: words.value.music, videoLoras: [] } : null,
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
    <template v-if="mix">
      <div class="co-tabs" role="group" aria-label="What they are known for">
        <button v-for="entry in BOT_KINDS" :key="entry.kind" type="button" :aria-pressed="kind === entry.kind" :aria-selected="kind === entry.kind" @click="pick(entry.kind)">{{ entry.icon }} {{ entry.one }}</button>
      </div>
      <div class="mx-stage">
        <div class="co-card mx-face">
          <div :key="`face-${rolled.portrait}`" class="mx-pop mx-portrait"><bot-portrait :name="words.name" :kind="kind" :src="portrait" /></div>
          <strong :key="words.name" class="mx-pop mx-name">{{ words.name }}</strong>
          <div v-if="portraits.length" class="co-row mx-tools">
            <button type="button" class="co-btn small" aria-label="Another face" @click="roll('portrait')">🎲 Face</button>
            <button type="button" class="co-btn small" :class="{ primary: kept.includes('portrait') }" :aria-pressed="kept.includes('portrait')" aria-label="Keep this face" @click="keep('portrait')">{{ kept.includes('portrait') ? '🔒' : '🔓' }}</button>
          </div>
        </div>
        <ul class="mx-slots">
          <li v-for="slot in slots" :key="slot" class="co-card mx-slot" :class="{ kept: kept.includes(slot) }">
            <div class="mx-line">
              <b>{{ labels[slot] }}</b>
              <span class="mx-tools">
                <button type="button" class="co-btn small" :aria-label="`Another ${labels[slot].toLowerCase()}`" @click="roll(slot)">🎲</button>
                <button type="button" class="co-btn small" :class="{ primary: kept.includes(slot) }" :aria-pressed="kept.includes(slot)" :aria-label="`Keep this ${labels[slot].toLowerCase()}`" @click="keep(slot)">{{ kept.includes(slot) ? '🔒' : '🔓' }}</button>
              </span>
            </div>
            <p :key="words[slot]" class="mx-pop">{{ words[slot] }}</p>
            <small v-if="slot === 'look' && look?.loras.length" class="co-note">Comes with {{ look.loras.length }} {{ look.loras.length === 1 ? 'LoRA' : 'LoRAs' }} that suit it</small>
          </li>
        </ul>
      </div>
      <div class="co-row mx-foot">
        <button type="button" class="co-btn mx-roll" @click="rollAll">🎲 Roll again</button>
        <button type="button" class="co-btn primary" @click="use">Use this one →</button>
      </div>
      <p class="sr-only" role="status">{{ spin ? `${words.name}. ${words.statement}` : '' }}</p>
    </template>
    <p v-else-if="!error" class="co-note" role="status">Shaking the drawers…</p>
  </section>
</template>

<style scoped>
.mx { display: grid; gap: 14px; min-width: 0; }
.co-tabs button[aria-pressed='true'] { background:#fff; color: var(--ink); box-shadow:0 4px 12px rgba(150, 50, 90, 0.16); }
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
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@keyframes pop { from { opacity: 0; transform: translateY(10px) scale(0.97); } }
@media (max-width: 720px) {
  .mx-stage { grid-template-columns: 1fr; }
  .mx-face { grid-template-columns: 96px 1fr; justify-items: start; text-align: left; }
  .mx-face .mx-tools { grid-column: 1 / -1; }
  .mx-foot { bottom: calc(84px + env(safe-area-inset-bottom)); }
}
@media (prefers-reduced-motion: reduce) { .mx-pop { animation: none; } }
</style>
