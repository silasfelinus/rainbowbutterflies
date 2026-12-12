<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretCardsMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretCardsMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const turned = ref<boolean[]>(props.mechanic.cards.map(() => false))
const count = computed(() => turned.value.filter(Boolean).length)

function turn(index: number) {
  if (turned.value[index]) return
  turned.value[index] = true
  emit('blip', count.value)
  if (count.value === props.mechanic.cards.length) emit('done')
}
</script>

<template>
  <div class="sv-cards">
    <button
      v-for="(card, index) in mechanic.cards"
      :key="index"
      type="button"
      class="sv-card"
      :class="{ 'is-turned': turned[index] }"
      :aria-pressed="turned[index]"
      @click="turn(index)"
    >
      <span class="sv-card-face" :aria-hidden="turned[index]">
        <span class="sv-big" aria-hidden="true">{{ card.front }}</span>
        <strong>{{ card.label }}</strong>
        <small>Tap to turn over</small>
      </span>
      <span v-if="turned[index]" class="sv-card-back">
        <strong>{{ card.label }}</strong>
        <span>{{ fill(card.back) }}</span>
      </span>
    </button>
  </div>
</template>
