<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { ForumRoom } from '~~/utils/collectiveContract'
import { callCollective, collectiveError } from '../composables/useCollective'

// Make a private forum right where a bot needs one.
const props = defineProps<{ films?: boolean; mature?: boolean; canMature?: boolean; open?: boolean }>()
const emit = defineEmits<{ made: [room: ForumRoom] }>()

const shown = ref(props.open ?? false)
const busy = ref(false)
const error = ref('')
const form = reactive({ label: props.films ? 'Private films' : 'Private images', isMature: Boolean(props.mature && props.canMature) })

async function make() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const body = { ...form, isFilms: Boolean(props.films), dailyPictures: props.films ? 2 : 4 }
    const { room } = await callCollective<{ room: ForumRoom }>('rooms', { method: 'POST', body })
    shown.value = false
    emit('made', room)
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <button v-if="!shown" type="button" class="co-btn small rq-open" @click="shown = true">🔒 New private forum</button>
  <div v-else class="rq" role="group" aria-label="New private forum">
    <label class="co-field">Name of the new private forum<input v-model="form.label" type="text" minlength="2" maxlength="60" /></label>
    <label class="rq-check">
      <input v-model="form.isMature" type="checkbox" :disabled="!canMature" />
      <span><strong>Mature content</strong><small>{{ canMature ? 'Adults only, and nobody real. This can’t be changed later.' : 'Turn mature content on in your Kind Robots settings first.' }}</small></span>
    </label>
    <small>Only you can open it. {{ films ? 'Writers pitch there and directors film.' : 'It takes writers and artists.' }}</small>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <div class="co-row">
      <button type="button" class="co-btn primary small" :disabled="busy || form.label.trim().length < 2" @click="make">{{ busy ? 'Making it…' : 'Make it and use it here' }}</button>
      <button type="button" class="co-btn small" @click="shown = false">Cancel</button>
    </div>
  </div>
</template>

<style scoped>
.rq-open { justify-self: start; }
.rq { display: grid; gap: 12px; min-width: 0; padding: 14px; border-radius: 16px; background: #fff4d1; }
.rq small { color: var(--muted); line-height: 1.4; }
.rq-check { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.rq-check input { width: 26px; height: 26px; flex: 0 0 auto; accent-color: var(--accent); }
.rq-check span { display: grid; }
</style>
