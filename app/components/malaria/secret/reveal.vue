<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretRevealMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretRevealMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const total = props.mechanic.columns * props.mechanic.rows
const cleared = ref<boolean[]>(Array.from({ length: total }, () => false))
const count = computed(() => cleared.value.filter(Boolean).length)
const finished = computed(() => count.value === total)

function clear(index: number) {
  if (cleared.value[index]) return
  cleared.value[index] = true
  emit('blip', count.value)
  if (finished.value) emit('done')
}

function clearAll() {
  cleared.value = cleared.value.map(() => true)
  emit('blip', total)
  emit('done')
}
</script>

<template>
  <div class="sv-reveal">
    <div class="sv-reveal-board" :style="{ '--cols': mechanic.columns }">
      <p class="sv-hidden-text" :aria-hidden="!finished">{{ fill(mechanic.hidden) }}</p>
      <div class="sv-tiles">
        <button
          v-for="index in total"
          :key="index"
          type="button"
          class="sv-tile"
          :class="{ 'is-clear': cleared[index - 1] }"
          :disabled="cleared[index - 1]"
          :aria-label="`Square ${index} of ${total}`"
          @click="clear(index - 1)"
        >
          <span aria-hidden="true">{{ cleared[index - 1] ? '' : mechanic.tile }}</span>
        </button>
      </div>
    </div>
    <p class="sv-meter" aria-live="polite">
      <template v-if="finished">{{ fill(mechanic.caption) }}</template>
      <template v-else>{{ count }} of {{ total }} squares cleared.</template>
    </p>
    <button v-if="!finished && count >= Math.ceil(total / 3)" type="button" class="sv-btn sv-quiet" @click="clearAll">Clear the rest</button>
  </div>
</template>
