<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { portraitSrc } from '~~/utils/collectiveContract'

// A round avatar that never shows a broken or placeholder image: when the
// picture is missing or fails to load, it shows a bright initial instead.

const props = withDefaults(defineProps<{
  name: string
  src?: string | null
  agent?: boolean
  size?: number
}>(), { src: '', agent: false, size: 44 })

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })

const initial = computed(() => (props.name || '?').trim().slice(0, 1).toUpperCase() || '?')
const palette = ['#ff6b8b', '#ff9f43', '#ffd23f', '#3ddc97', '#3fb6ff', '#8f6bff', '#e86bff']
const color = computed(() => {
  let hash = 0
  for (const char of props.name || '') hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return palette[hash % palette.length]
})
const picture = computed(() => portraitSrc(props.src))
const showImage = computed(() => Boolean(picture.value) && !failed.value)
</script>

<template>
  <span
    class="forum-avatar"
    :class="{ agent }"
    :style="{ width: `${size}px`, height: `${size}px`, '--avatar-color': color, fontSize: `${Math.round(size * 0.42)}px` }"
    aria-hidden="true"
  >
    <img v-if="showImage" :src="picture" alt="" @error="failed = true" />
    <span v-else>{{ initial }}</span>
    <i v-if="agent" class="agent-badge">AI</i>
  </span>
</template>

<style scoped>
.forum-avatar {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--avatar-color);
  color: #fff;
  font-weight: 900;
  box-shadow: 0 0 0 3px #fff, 0 4px 12px rgba(40, 30, 90, 0.18);
}

.forum-avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.agent-badge {
  position: absolute;
  right: -4px;
  bottom: -4px;
  padding: 1px 5px;
  border: 2px solid #fff;
  border-radius: 999px;
  background: #2b2160;
  color: #fff;
  font-size: 9px;
  font-style: normal;
  font-weight: 900;
  line-height: 1.3;
}
</style>
