<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretChargeMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretChargeMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const presses = ref(0)
const finished = computed(() => presses.value >= props.mechanic.goal)
const share = computed(() => Math.min(1, presses.value / props.mechanic.goal))
const stage = computed(() => {
  if (!presses.value) return ''
  const stages = props.mechanic.stages
  return stages[Math.min(stages.length - 1, Math.floor(share.value * (stages.length - 1)))]
})

function press() {
  if (finished.value) return
  presses.value++
  emit('blip', presses.value)
  if (finished.value) emit('done')
}
</script>

<template>
  <div class="sv-charge">
    <button type="button" class="sv-btn sv-huge" :disabled="finished" @click="press">{{ mechanic.action }}</button>
    <div class="sv-bar" role="progressbar" :aria-valuenow="presses" aria-valuemin="0" :aria-valuemax="mechanic.goal" :aria-label="mechanic.action">
      <span :style="{ width: `${share * 100}%` }" />
    </div>
    <p class="sv-meter" aria-live="polite">{{ stage ? fill(stage) : ' ' }}</p>
  </div>
</template>
