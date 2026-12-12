<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { SecretSequenceMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretSequenceMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()

// Server and browser start from the same rotated order, then the browser shuffles.
const steps = props.mechanic.steps.map((step, index) => ({ ...step, index }))
const half = Math.ceil(steps.length / 2)
const order = ref([...steps.slice(half), ...steps.slice(0, half)])
const placed = ref<number[]>([])
const warning = ref('')
const finished = computed(() => placed.value.length === steps.length)

onMounted(() => {
  const shuffled = [...steps]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  if (shuffled.every((step, i) => step.index === i)) shuffled.reverse()
  order.value = shuffled
})

function choose(index: number) {
  if (placed.value.includes(index) || finished.value) return
  if (index !== placed.value.length) {
    warning.value = props.mechanic.wrong
    return
  }
  warning.value = ''
  placed.value.push(index)
  emit('blip', placed.value.length)
  if (finished.value) emit('done')
}
</script>

<template>
  <div class="sv-sequence">
    <ol class="sv-placed" aria-label="Your order so far">
      <li v-for="index in placed" :key="index"><span aria-hidden="true">{{ steps[index]!.icon }}</span> {{ fill(steps[index]!.label) }}</li>
    </ol>
    <div class="sv-options">
      <button
        v-for="step in order"
        :key="step.index"
        type="button"
        class="sv-btn sv-step"
        :disabled="placed.includes(step.index)"
        @click="choose(step.index)"
      >
        <span aria-hidden="true">{{ step.icon }}</span> {{ fill(step.label) }}
      </button>
    </div>
    <p class="sv-meter" aria-live="polite">{{ warning ? fill(warning) : `${placed.length} of ${steps.length} in place.` }}</p>
  </div>
</template>
