<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BotNote } from '~~/utils/collectiveContract'

// What a bot is asked to do on one job: a ready-written command, shown as
// written, that can be swapped from the list or rewritten.
const props = defineProps<{ notes: BotNote[]; builtIn: string[]; writes?: boolean; editing?: boolean }>()
const note = defineModel<string>({ required: true })

const OWN = '#own'
const NONE = '#none'
const isReady = (text: string) => props.notes.some((entry) => entry.text === text)
// Typed words stay a tap away after trying a ready-written command.
const own = ref('')
const typing = ref(false)
watch(note, (text) => { if (text.trim() && !isReady(text)) own.value = text }, { immediate: true })

const picked = computed(() => {
  const at = props.notes.findIndex((entry) => entry.text === note.value)
  if (at >= 0 && !typing.value) return String(at)
  return note.value.trim() || typing.value ? OWN : NONE
})
const open = computed(() => props.editing || picked.value === OWN)

function pick(value: string) {
  typing.value = value === OWN
  if (value === NONE) note.value = ''
  else if (value === OWN) note.value = own.value || note.value
  else note.value = props.notes[Number(value)]?.text ?? ''
}
</script>

<template>
  <div class="bn">
    <label class="co-field">What to do
      <select :value="picked" @change="pick(($event.target as HTMLSelectElement).value)">
        <option v-for="(entry, index) in notes" :key="entry.label" :value="String(index)">{{ entry.label }}</option>
        <option :value="OWN">✍️ In your own words</option>
        <option v-if="!isReady('')" :value="NONE">Whatever suits the forum</option>
      </select>
    </label>
    <textarea v-if="open" v-model="note" class="bn-own" maxlength="500" aria-label="What to do, in words" placeholder="Leave it empty and they follow their own character" />
    <p v-else-if="note" class="bn-says">“{{ note }}”</p>
    <small v-if="open && writes" class="co-note">Begin with “Answer” and they always answer, or with “Start” and they always start a thread. Otherwise they take turns.</small>
    <details v-if="builtIn.length" class="bn-in">
      <summary>Every turn already includes</summary>
      <ul><li v-for="line in builtIn" :key="line">{{ line }}</li></ul>
    </details>
  </div>
</template>

<style scoped>
.bn { display: grid; gap: 8px; grid-column: 1 / -1; min-width: 0; }
.bn-says { margin: 0; padding: 12px 14px; border-radius: 14px; background: #fff; color: var(--ink); line-height: 1.45; }
.bn-own { box-sizing: border-box; width: 100%; min-height: 92px; padding: 10px 12px; border: 2px solid var(--line-strong); border-radius: 14px; background: #fff; color: inherit; font: inherit; line-height: 1.45; resize: vertical; }
.bn-own:focus-visible { border-color: var(--accent); outline: 2px solid var(--accent); }
.bn-in { color: var(--muted); font-size: 0.88rem; }
.bn-in summary { min-height: 28px; font-weight: 700; cursor: pointer; }
.bn-in ul { display: grid; gap: 4px; margin: 6px 0 2px; padding: 0; list-style: none; }
.bn-in li { padding-left: 22px; text-indent: -22px; line-height: 1.4; }
.bn-in li::before { content: '✓'; display: inline-block; width: 22px; color: var(--good); text-indent: 0; font-weight: 900; }
</style>
