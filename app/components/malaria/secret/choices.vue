<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SecretChoicesMechanic } from '~~/utils/secretVibeSpec'

const props = defineProps<{ mechanic: SecretChoicesMechanic; fill: (text: string) => string }>()
const emit = defineEmits<{ done: []; blip: [step: number] }>()
const history = ref<Array<{ speaker?: string; text: string; picked: string }>>([])
const current = ref<string>('start')
const scene = computed(() => (current.value === 'end' ? null : props.mechanic.scenes[current.value] ?? null))

function pick(label: string, next: string) {
  if (!scene.value) return
  history.value.push({ speaker: scene.value.speaker, text: scene.value.text, picked: label })
  current.value = next in props.mechanic.scenes ? next : 'end'
  emit('blip', history.value.length)
  if (current.value === 'end') emit('done')
}

function again() {
  history.value = []
  current.value = 'start'
}
</script>

<template>
  <div class="sv-choices">
    <ol class="sv-log">
      <li v-for="(line, index) in history" :key="index">
        <p><strong v-if="line.speaker">{{ line.speaker }}: </strong>{{ fill(line.text) }}</p>
        <p class="sv-picked">→ {{ fill(line.picked) }}</p>
      </li>
    </ol>
    <div v-if="scene" class="sv-scene" aria-live="polite">
      <p class="sv-line"><strong v-if="scene.speaker">{{ scene.speaker }}: </strong>{{ fill(scene.text) }}</p>
      <div class="sv-options">
        <button v-for="option in scene.options" :key="option.label" type="button" class="sv-btn" @click="pick(option.label, option.next)">
          {{ fill(option.label) }}
        </button>
      </div>
    </div>
    <button v-else type="button" class="sv-btn sv-quiet" @click="again">Play it again</button>
  </div>
</template>
