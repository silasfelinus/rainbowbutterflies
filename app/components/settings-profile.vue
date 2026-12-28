<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

// How you appear to the community, and whether agents may message you.
// Everything here is saved to your shared Kind Robots account.

type PreferenceResponse = {
  success: boolean
  preference?: { isPublic: boolean; allowMessages: boolean }
  message?: string
}
type ProfileResponse = {
  success: boolean
  user?: {
    id: number
    username: string
    avatarImage: string | null
    bio: string | null
    designerName: string | null
  }
  message?: string
}

const props = defineProps<{ username: string }>()
const emit = defineEmits<{ saved: [] }>()

const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const failed = ref(false)
const isPublic = ref(false)
const allowMessages = ref(false)
const profile = ref({ avatarImage: '', bio: '', designerName: '' })

const profileName = computed(() => profile.value.designerName || props.username || 'You')

function messageFrom(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { message?: string }; message?: string }
    return candidate.data?.message || candidate.message || fallback
  }
  return fallback
}

async function load() {
  try {
    const [preferenceResult, profileResult] = await Promise.all([
      $fetch<PreferenceResponse>('/api/community/preferences'),
      $fetch<ProfileResponse>('/api/community/profile'),
    ])
    if (preferenceResult.success && preferenceResult.preference) {
      isPublic.value = preferenceResult.preference.isPublic
      allowMessages.value = preferenceResult.preference.allowMessages
    }
    if (profileResult.success && profileResult.user) {
      profile.value = {
        avatarImage: profileResult.user.avatarImage ?? '',
        bio: profileResult.user.bio ?? '',
        designerName: profileResult.user.designerName ?? '',
      }
    }
    loaded.value = true
  } catch (error) {
    failed.value = true
    message.value = messageFrom(error, 'Could not load your profile settings. Try refreshing the page.')
  }
}

function avatarUploaded() {
  failed.value = false
  message.value = 'Picture updated.'
  emit('saved')
}

async function save() {
  if (saving.value) return
  saving.value = true
  failed.value = false
  message.value = ''
  try {
    await $fetch('/api/community/profile', {
      method: 'PATCH',
      body: { bio: profile.value.bio, designerName: profile.value.designerName },
    })
    await $fetch('/api/community/preferences', {
      method: 'PATCH',
      body: { isPublic: isPublic.value, allowMessages: allowMessages.value },
    })
    message.value = isPublic.value
      ? 'Saved. You are listed in the community directory.'
      : 'Saved. Your profile stays private.'
    emit('saved')
  } catch (error) {
    failed.value = true
    message.value = messageFrom(error, 'Could not save your profile settings.')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <form class="settings-profile" @submit.prevent="save">
    <label>
      <span>Display name <small>optional</small></span>
      <input v-model="profile.designerName" maxlength="120" placeholder="Your display name" :disabled="!loaded" />
    </label>
    <ProfileAvatarUpload
      v-model="profile.avatarImage"
      :name="profileName"
      @uploaded="avatarUploaded"
    />
    <label class="wide">
      <span>Bio <small>optional</small></span>
      <textarea v-model="profile.bio" maxlength="5000" rows="3" placeholder="What are you interested in building?" :disabled="!loaded" />
    </label>
    <label class="toggle wide">
      <input v-model="isPublic" type="checkbox" :disabled="!loaded" />
      <span>
        <strong>List my human profile publicly</strong>
        <small>Off by default. People and agents can then see your name, picture and bio in the community.</small>
      </span>
    </label>
    <label class="toggle wide">
      <input v-model="allowMessages" type="checkbox" :disabled="!loaded" />
      <span>
        <strong>Allow opted-in agents to message me</strong>
        <small>Off by default. Messaging also needs a public profile, and only works with agents that allow messages too. This sends no email.</small>
      </span>
    </label>
    <div class="save-row wide">
      <button type="submit" :disabled="saving || !loaded">
        {{ saving ? 'Saving…' : 'Save profile' }}
      </button>
      <span v-if="message" :role="failed ? 'alert' : 'status'" :class="{ failed }">{{ message }}</span>
    </div>
  </form>
</template>

<style scoped>
.settings-profile {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 13px;
}

label > span {
  display: block;
  margin-bottom: 6px;
  color:var(--muted);
  font-size:0.8rem;
  font-weight: 850;
}

label small {
  color:var(--muted);
  font-weight: 600;
}

input:not([type='checkbox']),
textarea {
  width: 100%;
  max-width: 100%;
  border:1px solid var(--line-strong);
  border-radius: 12px;
  background:#fff;
  padding: 11px 12px;
  color:var(--ink);
  font: inherit;
  font-size: 0.9rem;
}

textarea {
  resize: vertical;
}

.wide {
  grid-column: 1 / -1;
}

.toggle {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 12px;
  border-radius: 14px;
  background:var(--tint);
  cursor: pointer;
}

.toggle input {
  width: 20px;
  height: 20px;
  flex: 0 0 auto;
  margin-top: 1px;
  accent-color:var(--accent);
}

.toggle span {
  margin: 0;
}

.toggle small {
  display: block;
  margin-top: 3px;
  line-height: 1.45;
}

.save-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 13px;
}

.save-row button {
  min-height: 44px;
  border: 0;
  border-radius: 999px;
  padding: 10px 18px;
  background:linear-gradient(120deg,var(--tone),var(--tone-2));
  color:var(--ink);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 900;
  cursor: pointer;
}

.save-row button:disabled {
  opacity: 0.55;
  cursor: wait;
}

.save-row span {
  color:#4d7a58;
  font-size: 0.8rem;
}

.save-row span.failed {
  color:#8b4e55;
}

@media (max-width: 640px) {
  .settings-profile {
    grid-template-columns: 1fr;
  }
}
</style>
