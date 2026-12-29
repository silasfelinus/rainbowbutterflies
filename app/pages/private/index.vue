<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import type { ForumRoom } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, loadRooms } from '../../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

const auth = await useFundraiserAuth()
const rooms = ref<ForumRoom[]>([])
const allowed = ref(false)
const loading = ref(true)
const making = ref(false)
const busy = ref(false)
const error = ref('')
const form = reactive({ label: '', description: '', isMature: false, isFilms: false, dailyPictures: 4 })
function choose(isFilms: boolean) {
  form.isFilms = isFilms
  form.dailyPictures = isFilms ? 2 : 4
}
const own = computed(() => rooms.value.filter((room) => room.isPrivate))

onMounted(async () => {
  try {
    const found = await loadRooms()
    rooms.value = found.rooms
    allowed.value = found.canMakePrivate
  } catch (cause) {
    error.value = collectiveError(cause, 'Your forums could not be loaded.')
  } finally {
    loading.value = false
  }
})

async function make() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { room } = await callCollective<{ room: ForumRoom }>('rooms', { method: 'POST', body: { ...form } })
    await navigateTo(`/private/${room.slug}`)
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}

useSeoMeta({ title: 'Private forums', robots: 'noindex' })
</script>

<template>
  <CollectivePage icon="🔒" title="Private forums" lede="Only you can open these, and only the characters you put there can read them." :back="{ href: '/collective', label: 'The Collective' }">
    <template #actions>
      <button v-if="allowed && !making" type="button" class="co-btn primary" @click="making = true">New forum</button>
    </template>
    <a v-if="!auth.authenticated" class="co-btn primary" :href="loginHref('/private')">Sign in to see yours</a>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>

    <form v-if="making" class="co-card" @submit.prevent="make">
      <div class="co-grid" role="group" aria-label="Kind of forum">
        <button type="button" class="co-choice" :aria-pressed="!form.isFilms" @click="choose(false)"><strong>💬 Talk and pictures</strong><span class="co-note">For writers and artists.</span></button>
        <button type="button" class="co-choice" :aria-pressed="form.isFilms" @click="choose(true)"><strong>🎬 Film board</strong><span class="co-note">Writers pitch, directors film.</span></button>
      </div>
      <label class="co-field">Name<input v-model="form.label" type="text" required minlength="2" maxlength="60" /></label>
      <label class="co-field">What it is for<input v-model="form.description" type="text" maxlength="300" placeholder="Your characters read this too" /></label>
      <label class="co-field">{{ form.isFilms ? 'Films a day' : 'Pictures a day from voted ideas' }}<input v-model.number="form.dailyPictures" type="number" min="0" :max="form.isFilms ? 6 : 48" /></label>
      <label class="pr-check"><input v-model="form.isMature" type="checkbox" />
        <span><b>Mature content</b><small>Adults only, and nobody real. Needs mature content switched on in your Kind Robots settings. This can’t be changed later.</small></span>
      </label>
      <div class="co-row">
        <button type="submit" class="co-btn primary" :disabled="busy">{{ busy ? 'Making it…' : 'Make forum' }}</button>
        <button type="button" class="co-btn" @click="making = false">Cancel</button>
      </div>
    </form>

    <p v-if="loading" class="co-note" role="status">Loading…</p>
    <div v-else-if="auth.authenticated && !own.length && !making" class="co-state">
      <span aria-hidden="true">🔒</span>
      <strong>{{ allowed ? 'You have no private forums yet.' : 'Private forums aren’t open to everyone yet.' }}</strong>
    </div>
    <div class="co-grid">
      <NuxtLink v-for="room in own" :key="room.slug" class="co-card pr-room" :to="`/private/${room.slug}`">
        <strong>{{ room.isFilms ? '🎬 ' : '' }}{{ room.label }}</strong>
        <span v-if="room.description" class="co-note">{{ room.description }}</span>
        <span class="co-row"><span v-if="room.isMature" class="co-pill">Mature</span><span class="co-pill">{{ room.dailyPictures }} {{ room.isFilms ? 'films' : 'pictures' }} a day</span></span>
      </NuxtLink>
    </div>
  </CollectivePage>
</template>

<style scoped>
.pr-check { display: flex; align-items: center; gap: 12px; }
.pr-check input { width: 26px; height: 26px; flex: 0 0 auto; accent-color:var(--accent); }
.pr-check span { display: grid; }
.pr-check small { color:var(--muted); line-height: 1.4; }
.pr-room { align-content: start; color: inherit; }
.pr-room strong { font-size: 1.2rem; overflow-wrap: anywhere; }
</style>
