<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretDialMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretDialMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const current = ref(-1)
const heard = ref<boolean[]>(props.mechanic.stations.map(() => false))
const count = computed(() => heard.value.filter(Boolean).length)
const station = computed(() => props.mechanic.stations[current.value] ?? null)

function tune(index: number) {
  const total = props.mechanic.stations.length
  current.value = ((index % total) + total) % total
  if (heard.value[current.value]) return
  heard.value[current.value] = true
  emit('blip', count.value)
  if (count.value === total) emit('done')
}
</script>

<template>
  <div class="sv-dial">
    <div class="sv-dial-row">
      <button type="button" class="sv-btn sv-knob" aria-label="Turn the dial back" @click="tune(current - 1)">◀</button>
      <div class="sv-dial-face" aria-hidden="true" :style="{ '--turn': `${(current + 1) * (300 / mechanic.stations.length)}deg` }"><span /></div>
      <button type="button" class="sv-btn sv-knob" aria-label="Turn the dial forward" @click="tune(current + 1)">▶</button>
    </div>
    <div class="sv-options">
      <button
        v-for="(item, index) in mechanic.stations"
        :key="index"
        type="button"
        class="sv-chip"
        :aria-pressed="current === index"
        @click="tune(index)"
      >
        {{ heard[index] ? '✓ ' : '' }}{{ fill(item.label) }}
      </button>
    </div>
    <p class="sv-line" aria-live="polite">{{ station ? fill(station.line) : 'Static. Turn the dial.' }}</p>
  </div>
</template>
