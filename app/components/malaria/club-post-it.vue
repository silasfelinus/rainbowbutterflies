<script setup lang="ts">
import { useFundraiserAuth } from "../../composables/useFundraisers"
const auth = await useFundraiserAuth()
type ClubState = { state: 'clue'; clue: string } | { state: 'invited' | 'joined'; title: string; pitch: string; shareUrl?: string }
const status = ref<ClubState | null>(null)
const name = ref('')
const busy = ref(false)
const failed = ref(false)
const shareLink = ref<HTMLInputElement | null>(null)
const copied = ref(false)
const badge = useState<number | null>('rainbow-club-badge-owner', () => null)

onMounted(async () => {
  try {
    status.value = await $fetch<ClubState>('/api/mission/rainbow-club')
  } catch {
    status.value = null
  }
})
async function copyViewLink() {
  const field = shareLink.value
  if (!field) return
  copied.value = false
  try {
    await navigator.clipboard.writeText(field.value)
    copied.value = true
  } catch {
    field.focus()
    field.select()
  }
}
async function send(join: boolean) {
  if (busy.value) return
  const owner = auth.value.user?.id
  if (!owner) return
  busy.value = true
  failed.value = false
  try {
    status.value = await $fetch<ClubState>('/api/mission/rainbow-club', {
      method: 'POST', body: join ? { join: true } : { name: name.value },
    })
    if (status.value.state === 'joined' && auth.value.user?.id === owner) badge.value = owner
    name.value = ''
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <details v-if="status" class="club-note">
    <summary><span aria-hidden="true">📝</span> One last Post-it</summary>
    <div v-if="status.state === 'clue'">
      <p>{{ status.clue }}</p>
      <form @submit.prevent="send(false)">
        <label for="club-name">The name</label>
        <input id="club-name" v-model="name" maxlength="100" autocomplete="off" required>
        <button type="submit" :disabled="busy">Try the name</button>
      </form>
    </div>
    <div v-else>
      <h2>{{ status.title }}</h2>
      <p v-if="status.state === 'joined'"><RainbowClubBadge /> You joined. Your club mark is on your account.</p>
      <template v-else>
        <p>{{ status.pitch }}</p>
        <button type="button" :disabled="busy" @click="send(true)">Join the club</button>
      </template>
      <details v-if="status.shareUrl">
        <summary>Share a view-only link</summary>
        <label for="club-view-link">Anyone with the link can view this pitch for 24 hours. It does not invite them to join.</label>
        <input id="club-view-link" ref="shareLink" :value="status.shareUrl" readonly @focus="($event.target as HTMLInputElement).select()">
        <button type="button" @click="copyViewLink">{{ copied ? 'Copied!' : 'Copy view-only link' }}</button>
      </details>
    </div>
    <p v-if="failed" role="status">That didn’t open anything.</p>
  </details>
</template>

<style scoped>
.club-note{max-width:36rem;margin:16px 0;padding:10px 16px 16px;color:#352d13;background:#ffe778;border:1px solid #a78b36;border-radius:2px 2px 14px 2px;box-shadow:3px 4px 0 #a78b36}
summary{min-height:44px;align-content:center;font-weight:850;cursor:pointer}
form{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
input,button{min-height:44px;max-width:100%;box-sizing:border-box;padding:5px 10px;color:#30234c;font:inherit;border:1px solid #665414;border-radius:6px;background:#fff}
button{cursor:pointer;font-weight:800}
</style>