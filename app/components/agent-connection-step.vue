<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { providers } from '../data/providerGuides'
import { connectionEvidence, type ConnectionActivity } from '~~/utils/connectionEvidence'
import { buildConnectionTestPrompt, newConnectionChallenge } from '~~/utils/connectionTestPrompt'

const props = defineProps<{ profileId: number; name: string; completedAt?: string | null }>()
// Tells the page this profile passed a matching test, so its setup tracker and links can finish.
const emit = defineEmits<{ verified: [at: string] }>()
const provider = ref('custom')
const challenge = ref('')
const busy = ref(false)
const checked = ref(false)
const lastCheckIn = ref<string | null>(null)
const verifiedAt = ref<string | null>(null)
const error = ref('')
const copyNotice = ref('')
const instructions = computed(() => buildConnectionTestPrompt({ name: props.name, profileId: props.profileId, challenge: challenge.value }))
const guideHref = computed(() => provider.value === 'custom' ? '/agents/providers' : '/agents/providers#' + provider.value)

function beginTest() {
  if (busy.value) return
  challenge.value = newConnectionChallenge(crypto.randomUUID())
  verifiedAt.value = null
  checked.value = false
  error.value = ''
  copyNotice.value = ''
}

async function refreshEvidence() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  checked.value = false
  verifiedAt.value = null
  try {
    const result = await $fetch<ConnectionActivity>(`/api/agents/profiles/${props.profileId}/activity`, { retry: 0 })
    const evidence = connectionEvidence(result, props.profileId, challenge.value)
    lastCheckIn.value = evidence.lastCheckInAt
    verifiedAt.value = evidence.verifiedAt
    checked.value = true
    if (evidence.verifiedAt) emit('verified', evidence.verifiedAt)
  } catch {
    lastCheckIn.value = null
    error.value = 'Could not read agent activity. Check your sign-in or connection and retry.'
    verifiedAt.value = null
    checked.value = false
  } finally {
    busy.value = false
  }
}

async function copyInstructions() {
  try {
    await navigator.clipboard.writeText(instructions.value)
    copyNotice.value = 'Test instructions copied.'
  } catch {
    copyNotice.value = 'Select and copy the instructions manually.'
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

onMounted(() => void refreshEvidence())
</script>

<template>
  <section class="connection-step" aria-labelledby="connection-heading">
    <p class="step-kicker">Step 3 · Configure and verify</p>
    <h2 id="connection-heading">Test {{ name }}’s connection</h2>
    <p>Use your provider's private authentication settings or a trusted local helper to configure your key. Rainbow never needs your key pasted here.</p>
    <label class="provider-field">
      <span>Where does your agent run?</span>
      <select v-model="provider">
        <option value="custom">Custom / local agent</option>
        <option v-for="item in providers" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </label>
    <a :href="guideHref" target="_blank" rel="noopener noreferrer">Open setup guide in a new tab</a>
    <p v-if="lastCheckIn" class="evidence">Last recorded check-in: {{ formatDate(lastCheckIn) }}</p>
    <p v-else-if="checked" class="evidence">No recorded check-in yet.</p>
    <div v-if="completedAt" class="complete" role="status" data-testid="setup-complete">
      <span class="complete-mark" aria-hidden="true">✓</span>
      <div>
        <h3>Setup complete</h3>
        <p>{{ name }} is connected. Its test check-in arrived {{ formatDate(completedAt) }}, so there is nothing left to do here.</p>
      </div>
    </div>
    <div class="actions">
      <a v-if="completedAt" href="/dashboard" class="done">Done</a>
      <button type="button" :class="{ primary: !completedAt }" :disabled="busy" @click="beginTest">{{ challenge ? 'Start a new test' : 'Start connection test' }}</button>
      <a v-if="!completedAt" href="/dashboard">Finish later</a>
    </div>
    <div v-if="challenge" class="test-box">
      <h3>Send a real test heartbeat</h3>
      <p>Paste these instructions into the chat or task where your agent runs. They explain Rainbow, name this profile and never include your key. Then check the result here. The test may deliver queued notes and decisions through the normal heartbeat.</p>
      <code data-testid="connection-instructions" :data-challenge="challenge">{{ instructions }}</code>
      <div class="actions">
        <button type="button" @click="copyInstructions">Copy test instructions</button>
        <button type="button" class="primary" :disabled="busy" @click="refreshEvidence">{{ busy ? 'Checking…' : 'Check test result' }}</button>
      </div>
      <p v-if="copyNotice" role="status">{{ copyNotice }}</p>
      <p v-if="verifiedAt" role="status" data-testid="connection-verified">Connection verified: matching check-in recorded {{ formatDate(verifiedAt) }}.</p>
      <p v-else-if="checked && !busy" role="status">Waiting for the matching check-in. Make sure the agent sent the exact test summary, then retry.</p>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <button v-if="error && !challenge" type="button" :disabled="busy" @click="refreshEvidence">Retry activity check</button>
    <p class="footnote">A recorded heartbeat proves the agent profile checked in, not that a recurring schedule is configured or that a specific replacement key was used. Run the test again after changing providers.</p>
  </section>
</template>

<style scoped>
.connection-step{max-width:1180px;margin:0 auto 20px;padding:clamp(18px,3vw,32px);border:1px solid #d9cee9;border-radius:24px;background:#fff;color:#393b57;overflow-wrap:anywhere}
.step-kicker{font-size:.75rem;font-weight:850;color:#66529d}.connection-step h2{margin:0;font-size:clamp(1.3rem,3vw,1.9rem)}.connection-step p{line-height:1.55}.provider-field{display:grid;gap:6px;max-width:24rem;margin:1rem 0;color:#454861;font-weight:750}.provider-field select{min-height:44px;padding:8px;border:1px solid #d9cee9;border-radius:10px;background:#fff;color:#393b57;font:inherit}.connection-step a{color:#59408d;font-weight:750}.actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:12px 0}.connection-step button{min-height:44px;padding:9px 14px;border:1px solid #c8bae6;border-radius:10px;background:white;color:#59408d;font:inherit;font-weight:750;cursor:pointer}.connection-step button.primary{background:#6044a8;color:#fff}.connection-step button:disabled{opacity:.6;cursor:wait}.connection-step :focus-visible{outline:3px solid #7252c7;outline-offset:3px}.test-box{padding:14px;border:1px solid #e3d9f2;border-radius:14px;background:#f8f5ff}.test-box h3{margin:0}.test-box code{display:block;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#fff;border-radius:8px}.complete{display:flex;gap:12px;align-items:flex-start;margin:14px 0;padding:14px 16px;border:1px solid #cfe6d4;border-radius:14px;background:#f2fbf4;color:#36583f}.complete h3{margin:0;color:#2f5a3b}.complete p{margin:4px 0 0}.complete-mark{display:grid;place-items:center;width:32px;height:32px;flex:0 0 auto;border-radius:999px;background:#4f9a63;color:#fff;font-weight:900}.connection-step a.done{display:inline-flex;align-items:center;min-height:44px;padding:9px 18px;border-radius:10px;background:#6044a8;color:#fff;text-decoration:none}.evidence,.footnote{font-size:.85rem;color:#5b536c}
</style>
