<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { SecretCatchMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretCatchMechanic; fill: (text: string) => string; reducedMotion: boolean }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()

// Positions start on an even grid so the server and browser agree, then
// scatter once the page is in the browser.
const spots = ref(
  Array.from({ length: props.mechanic.goal }, (_, index) => ({
    x: 8 + ((index * 37) % 84),
    y: 10 + ((index * 23) % 70),
    delay: (index % 5) * 0.4,
    caught: false,
  })),
)
const count = computed(() => spots.value.filter((spot) => spot.caught).length)
const cheer = computed(() => (count.value ? props.mechanic.cheers[Math.min(count.value, props.mechanic.cheers.length) - 1] : ''))

onMounted(() => {
  spots.value = spots.value.map((spot) => ({ ...spot, x: 6 + Math.random() * 82, y: 8 + Math.random() * 74 }))
})

function grab(index: number) {
  const spot = spots.value[index]
  if (!spot || spot.caught) return
  spot.caught = true
  emit('blip', count.value)
  if (count.value === props.mechanic.goal) emit('done')
}
</script>

<template>
  <div class="sv-catch">
    <div class="sv-field" :class="{ 'is-still': reducedMotion }">
      <button
        v-for="(spot, index) in spots"
        :key="index"
        type="button"
        class="sv-target"
        :class="{ 'is-caught': spot.caught }"
        :style="{ left: `${spot.x}%`, top: `${spot.y}%`, animationDelay: `${spot.delay}s` }"
        :disabled="spot.caught"
        :aria-label="spot.caught ? 'Caught' : `Catch number ${index + 1}`"
        @click="grab(index)"
      >
        <span aria-hidden="true">{{ spot.caught ? mechanic.caught : mechanic.target }}</span>
      </button>
    </div>
    <p class="sv-meter" aria-live="polite">
      <strong>{{ count }} / {{ mechanic.goal }}</strong>
      <span v-if="cheer"> {{ fill(cheer) }}</span>
    </p>
  </div>
</template>
