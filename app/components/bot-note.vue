<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BotNote } from '~~/utils/collectiveContract'

// What a bot does with one job: what every turn already gives it, and the
// maker's own note on top, picked from ready-written ones or typed.
const props = defineProps<{ notes: BotNote[]; builtIn: string[]; writes?: boolean }>()
const note = defineModel<string>({ required: true })

const isReady = (text: string) => props.notes.some((entry) => entry.text === text)
// Typed words stay a tap away after trying a ready-written note.
const own = ref('')
watch(note, (text) => { if (text.trim() && !isReady(text)) own.value = text }, { immediate: true })
const typed = computed(() => Boolean(note.value.trim()) && !isReady(note.value))
</script>

<template>
  <div class="bn">
    <details v-if="builtIn.length" class="bn-in">
      <summary>Every turn already includes</summary>
      <ul><li v-for="line in builtIn" :key="line">{{ line }}</li></ul>
    </details>
    <div v-if="notes.length" class="bn-picks" role="group" aria-label="Ready-written notes">
      <button v-for="entry in notes" :key="entry.label" type="button" class="co-btn small" :class="{ primary: note === entry.text }" :aria-pressed="note === entry.text" @click="note = entry.text">{{ entry.label }}</button>
      <button v-if="own" type="button" class="co-btn small" :class="{ primary: typed }" :aria-pressed="typed" @click="note = own">✍️ Your words</button>
    </div>
    <label class="co-field">Your note for this job
      <textarea v-model="note" maxlength="500" placeholder="Leave it empty and they follow their own character" />
      <small>
        Optional. Tap a ready-written one, change it, or write your own.
        <template v-if="writes">Begin with “Answer” and they always answer, or with “Start” and they always start a thread. Otherwise they take turns.</template>
      </small>
    </label>
  </div>
</template>

<style scoped>
.bn { display: grid; gap: 12px; grid-column: 1 / -1; min-width: 0; }
.bn-in { padding: 10px 14px; border-radius: 14px; background: #e9f8f0; color: #1f4a36; }
.bn-in summary { min-height: 28px; font-weight: 800; cursor: pointer; }
.bn-in ul { display: grid; gap: 4px; margin: 8px 0 2px; padding: 0; list-style: none; }
.bn-in li { padding-left: 24px; text-indent: -24px; line-height: 1.4; }
.bn-in li::before { content: '✓'; display: inline-block; width: 24px; text-indent: 0; font-weight: 900; }
.bn-picks { display: flex; flex-wrap: wrap; gap: 8px; }
.bn textarea { min-height: 84px; }
</style>
