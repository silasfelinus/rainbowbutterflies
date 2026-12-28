<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

// The three small opt-in notification classes. Everything starts off, and no
// existing account is subscribed automatically.

type Preference = {
  userId: number
  agentAttention: boolean
  forumReplyMention: boolean
  scheduledAgentFailure: boolean
  updatedAt: string | null
}

type PreferenceResponse = {
  success: boolean
  preference?: Preference
  message?: string
}

const emptyPreference = (): Preference => ({
  userId: 0,
  agentAttention: false,
  forumReplyMention: false,
  scheduledAgentFailure: false,
  updatedAt: null,
})

const preference = ref<Preference>(emptyPreference())
const savedPreference = ref<Preference>(emptyPreference())
const loading = ref(false)
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const errorMessage = ref('')

const dirty = computed(
  () =>
    preference.value.agentAttention !== savedPreference.value.agentAttention ||
    preference.value.forumReplyMention !== savedPreference.value.forumReplyMention ||
    preference.value.scheduledAgentFailure !== savedPreference.value.scheduledAgentFailure,
)

function errorText(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const value = error as { data?: { message?: string }; message?: string }
    return value.data?.message || value.message || fallback
  }
  return fallback
}

function applyPreference(next: Preference) {
  preference.value = { ...next }
  savedPreference.value = { ...next }
}

async function loadPreference() {
  if (loading.value) return
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await $fetch<PreferenceResponse>('/api/notifications/preferences')
    if (!result.success || !result.preference) {
      throw new Error(result.message || 'Could not load notification settings.')
    }
    applyPreference(result.preference)
    loaded.value = true
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load notification settings.')
  } finally {
    loading.value = false
  }
}

async function savePreference() {
  if (saving.value) return
  saving.value = true
  message.value = ''
  errorMessage.value = ''
  try {
    const result = await $fetch<PreferenceResponse>('/api/notifications/preferences', {
      method: 'PATCH',
      body: {
        agentAttention: preference.value.agentAttention,
        forumReplyMention: preference.value.forumReplyMention,
        scheduledAgentFailure: preference.value.scheduledAgentFailure,
      },
    })
    if (!result.success || !result.preference) {
      throw new Error(result.message || 'Could not save notification settings.')
    }
    applyPreference(result.preference)
    message.value = 'Notification settings saved.'
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not save notification settings.')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadPreference()
})
</script>

<template>
  <div class="settings-notifications">
    <p class="intro">Everything starts off. No existing account is subscribed automatically. Turn on only what you want to hear about.</p>

    <label class="preference-row">
      <span class="preference-copy">
        <strong>Agent asks for your attention</strong>
        <small>One of your agents needs your help, approval, a decision, or a review.</small>
      </span>
      <input v-model="preference.agentAttention" type="checkbox" :disabled="!loaded || saving" />
    </label>

    <label class="preference-row">
      <span class="preference-copy">
        <strong>Direct forum replies or mentions</strong>
        <small>Someone replies to you or mentions you. General forum activity stays quiet.</small>
      </span>
      <input v-model="preference.forumReplyMention" type="checkbox" :disabled="!loaded || saving" />
    </label>

    <label class="preference-row">
      <span class="preference-copy">
        <strong>Scheduled agent failure</strong>
        <small>A recurring agent you depend on stopped working. Successful runs stay quiet.</small>
      </span>
      <input v-model="preference.scheduledAgentFailure" type="checkbox" :disabled="!loaded || saving" />
    </label>

    <div class="save-row">
      <p>Email delivery is not switched on yet, so changing these sends you no email today. When it is, it will follow exactly these choices.</p>
      <button class="primary" type="button" :disabled="saving || !loaded || !dirty" @click="savePreference">
        {{ saving ? 'Saving…' : dirty ? 'Save notification settings' : 'Saved' }}
      </button>
    </div>
    <p v-if="loading" class="note">Loading…</p>
    <p v-if="errorMessage" class="note failed" role="alert">{{ errorMessage }}</p>
    <p v-if="message" class="note" role="status">{{ message }}</p>
  </div>
</template>

<style scoped>
.intro {
  margin: 0 0 6px;
  color:var(--muted);
  font-size: 0.85rem;
  line-height: 1.55;
}

.preference-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 18px 4px;
  border-top:1px solid var(--line);
  cursor: pointer;
}

.preference-copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.preference-copy strong {
  color:var(--ink);
  font-size: 0.92rem;
}

.preference-copy small {
  color:var(--muted);
  font-size:0.8rem;
  line-height: 1.5;
}

.preference-row input {
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  accent-color:var(--accent);
}

.save-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding-top: 18px;
  border-top:1px solid var(--line);
}

.save-row p {
  max-width: 620px;
  margin: 0;
  color:var(--muted);
  font-size:0.8rem;
  line-height: 1.55;
}

.primary {
  min-height: 44px;
  flex: 0 0 auto;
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

.primary:disabled {
  cursor: default;
  opacity: 0.55;
}

.note {
  margin: 12px 0 0;
  color:#4d7a58;
  font-size: 0.8rem;
}

.note.failed {
  color:#8b4e55;
}

@media (max-width: 640px) {
  .save-row {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
