<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ArtModel } from '~~/utils/collectiveContract'

const picked = defineModel<number[]>({ required: true })
const props = defineProps<{ title: string; hint: string; models: ArtModel[]; most: number }>()

const SHOWN = 40
const query = ref('')
const chosen = computed(() => props.models.filter((model) => picked.value.includes(model.id)))
const found = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return props.models.filter(
    (model) => !picked.value.includes(model.id) && (!needle || `${model.label} ${model.family}`.toLowerCase().includes(needle)),
  )
})

function toggle(id: number) {
  if (picked.value.includes(id)) picked.value = picked.value.filter((entry) => entry !== id)
  else if (picked.value.length < props.most) picked.value = [...picked.value, id]
}
</script>

<template>
  <fieldset class="mp">
    <legend>{{ title }} <span class="co-pill">{{ picked.length }} of {{ most }}</span></legend>
    <p class="co-note">{{ hint }}</p>
    <div v-if="chosen.length" class="mp-chosen">
      <div v-for="model in chosen" :key="model.id" class="co-row">
        <button type="button" class="co-btn small primary" :aria-label="`Remove ${model.label}`" @click="toggle(model.id)">{{ model.label }} ✕</button>
        <slot name="extra" :model="model" />
      </div>
    </div>
    <label v-if="models.length > 8" class="co-field">
      <span class="mp-hidden">Search</span>
      <input v-model="query" type="search" :placeholder="`Search ${models.length} to choose from`" />
    </label>
    <div class="mp-list">
      <button v-for="model in found.slice(0, SHOWN)" :key="model.id" type="button" class="co-btn small" :disabled="picked.length >= most" @click="toggle(model.id)">
        {{ model.label }} <small>{{ model.family }}</small>
      </button>
    </div>
    <p v-if="!models.length" class="co-note">None are set up yet.</p>
    <p v-else-if="found.length > SHOWN" class="co-note">{{ found.length - SHOWN }} more. Search to find them.</p>
  </fieldset>
</template>

<style scoped>
.mp { display: grid; gap: 10px; min-width: 0; margin: 0; padding: 0; border: 0; }
legend { padding: 0; margin-bottom: 4px; font-weight: 800; }
.mp p { margin: 0; }
.mp-chosen { display: grid; gap: 8px; }
.mp-list { display: flex; flex-wrap: wrap; gap: 8px; max-height: 320px; overflow-y: auto; padding: 3px; }
.mp-list .co-btn { max-width: 100%; overflow-wrap: anywhere; }
.mp-list small { color: var(--muted); }
.mp-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
