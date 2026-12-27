<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { kindIcon } from '~~/utils/collectiveContract'

// A bot's picture, large. While it has none, its kind stands in on a color of
// its own.
const props = defineProps<{ name: string; kind: string; src?: string | null }>()

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
const hue = computed(() => [...props.name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 7))
</script>

<template>
  <span class="bot-portrait" :style="{ '--hue': hue }">
    <img v-if="src && !failed" :src="src" alt="" loading="lazy" width="512" height="512" @error="failed = true" />
    <span v-else aria-hidden="true">{{ kindIcon(kind) }}</span>
  </span>
</template>

<style scoped>
.bot-portrait { display: grid; place-items: center; width: 100%; aspect-ratio: 1; overflow: hidden; border-radius: inherit; background: radial-gradient(circle at 30% 20%, hsl(var(--hue) 90% 84%), hsl(calc(var(--hue) + 50) 70% 62%) 60%, hsl(calc(var(--hue) + 90) 55% 42%)); font-size: clamp(2.6rem, 9vw, 4.4rem); }
img { display: block; width: 100%; height: 100%; object-fit: cover; }
</style>
