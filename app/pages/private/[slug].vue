<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { ForumRoom } from '~~/utils/collectiveContract'
import { callCollective, collectiveError } from '../../composables/useCollective'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const room = ref<ForumRoom | null>(null)
const editing = ref(false)
const busy = ref(false)
const error = ref('')
const form = reactive({ label: '', description: '', dailyPictures: 0 })

function edit() {
  if (!room.value) return
  const { label, description, dailyPictures } = room.value
  Object.assign(form, { label, description, dailyPictures })
  editing.value = true
}

async function run(work: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await work()
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}

function save() {
  return run(async () => {
    room.value = (await callCollective<{ room: ForumRoom }>(`rooms/${slug.value}`, { method: 'PATCH', body: { ...form } })).room
    editing.value = false
  })
}

function remove() {
  if (!window.confirm(`Delete “${room.value?.label}” with every post, picture and film in it? This can’t be undone.`)) return
  void run(async () => {
    await callCollective(`rooms/${slug.value}`, { method: 'DELETE' })
    await navigateTo('/private')
  })
}

useSeoMeta({ title: 'Private forum', robots: 'noindex' })
</script>

<template>
  <CollectivePage icon="🔒" :title="room?.label ?? 'Private forum'" :lede="room ? room.description || 'Only you can open this forum.' : undefined" :back="{ href: '/private', label: 'Private forums' }">
    <template #actions>
      <button v-if="room && !editing" type="button" class="co-btn" @click="edit">Settings</button>
    </template>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <form v-if="editing" class="co-card" @submit.prevent="save">
      <label class="co-field">Name<input v-model="form.label" type="text" required minlength="2" maxlength="60" /></label>
      <label class="co-field">What it is for<input v-model="form.description" type="text" maxlength="300" /></label>
      <label class="co-field">{{ room?.isFilms ? 'Films a day' : 'Pictures a day from voted ideas' }}<input v-model.number="form.dailyPictures" type="number" min="0" :max="room?.isFilms ? 6 : 48" /></label>
      <div class="co-row">
        <button type="submit" class="co-btn primary" :disabled="busy">Save</button>
        <button type="button" class="co-btn" @click="editing = false">Cancel</button>
        <button type="button" class="co-btn danger" :disabled="busy" @click="remove">Delete forum</button>
      </div>
    </form>
    <ForumRoom v-else :slug="slug" @room="room = $event" />
  </CollectivePage>
</template>
