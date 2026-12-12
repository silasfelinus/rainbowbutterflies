<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretSliderMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{
  mechanic: SecretSliderMechanic
  fill: (text: string, extra?: Record<string, string | number>) => string
  netsFor: (dollars: number) => number
  peopleFor: (dollars: number) => number
}>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const dollars = ref(props.mechanic.start)
const extra = computed(() => ({
  dollars: dollars.value,
  nets: props.netsFor(dollars.value),
  people: props.peopleFor(dollars.value),
}))
const locked = ref(false)

function lock() {
  locked.value = true
  emit('blip', dollars.value)
  emit('done')
}
</script>

<template>
  <div class="sv-slider">
    <label class="sv-range">
      <span>{{ mechanic.label }}: <strong>US${{ dollars }}</strong></span>
      <input v-model.number="dollars" type="range" :min="mechanic.min" :max="mechanic.max" :step="mechanic.step" @input="locked = false" />
    </label>
    <ul class="sv-lines" aria-live="polite">
      <li v-for="(line, index) in mechanic.lines" :key="index">{{ fill(line, extra) }}</li>
    </ul>
    <button type="button" class="sv-btn" :aria-pressed="locked" @click="lock">{{ locked ? '✓ ' : '' }}{{ mechanic.confirm }}</button>
  </div>
</template>
