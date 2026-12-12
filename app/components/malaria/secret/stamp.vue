<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretStampMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretStampMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const stamped = ref<boolean[]>(props.mechanic.spots.map(() => false))
const count = computed(() => stamped.value.filter(Boolean).length)

function stamp(index: number) {
  if (stamped.value[index]) return
  stamped.value[index] = true
  emit('blip', count.value)
  if (count.value === props.mechanic.spots.length) emit('done')
}
</script>

<template>
  <div class="sv-stamps">
    <button
      v-for="(spot, index) in mechanic.spots"
      :key="index"
      type="button"
      class="sv-stamp-spot"
      :class="{ 'is-stamped': stamped[index] }"
      :aria-pressed="stamped[index]"
      @click="stamp(index)"
    >
      <span class="sv-big" aria-hidden="true">{{ spot.icon }}</span>
      <strong>{{ fill(spot.label) }}</strong>
      <span v-if="stamped[index]" class="sv-stamp-mark" aria-hidden="true">{{ mechanic.stamp }}</span>
      <span v-if="stamped[index]" class="sv-stamp-line">{{ fill(spot.line) }}</span>
      <small v-else>Tap to stamp</small>
    </button>
  </div>
</template>
