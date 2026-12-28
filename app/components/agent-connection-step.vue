<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { providers } from '../data/providerGuides'
import { connectionEvidence, type ConnectionActivity } from '~~/utils/connectionEvidence'
import { buildConnectionTestPrompt, newConnectionChallenge } from '~~/utils/connectionTestPrompt'

const props = defineProps<{ profileId: number; name: string; completedAt?: string | null; lastCheckInAt?: string | null }>()
// Tells the page this profile passed a matching test, so its setup tracker and links can finish.
const emit = defineEmits<{ verified: [at: string]; checkedIn: [at: string] }>()
const provider = ref('custom')
const challenge = ref('')
const busy = ref(false)
const checked = ref(false)
const lastCheckIn = ref<string | null>(null)
const verifiedAt = ref<string | null>(null)
const error = ref('')
const copyNotice = ref('')
const instructions = computed(() => buildConnectionTestPrompt({ name: props.name, profileId: props.profileId, challenge: challenge.value }))
// Any recorded check-in proves the agent's key reached Kind Robots, so a profile
// that has checked in before counts as connected even after a reload.
const connectedAt = computed(() => props.completedAt || lastCheckIn.value || props.lastCheckInAt || null)
const testing = computed(() => !!challenge.value)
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
    if (evidence.lastCheckInAt) emit('checkedIn', evidence.lastCheckInAt)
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
    <p class="step-kicker">{{ connectedAt && !testing ? 'Connection' : 'Step 3 · Configure and verify' }}</p>
    <h2 id="connection-heading">{{ connectedAt && !testing ? `${name} is connected` : `Test ${name}’s connection` }}</h2>
    <p v-if="!connectedAt || testing">Add the key to your provider’s secret settings, then run one check-in.</p>
    <template v-if="!connectedAt || testing">
    <label class="provider-field">
      <span>Where does your agent run?</span>
      <select v-model="provider">
        <option value="custom">Custom / local agent</option>
        <option v-for="item in providers" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </label>
    <a :href="guideHref" target="_blank" rel="noopener noreferrer">Open setup guide in a new tab</a>
    </template>
    <p v-if="!connectedAt && checked" class="evidence">No recorded check-in yet.</p>
    <div v-if="connectedAt" class="complete" role="status" data-testid="setup-complete">
      <span class="complete-mark" aria-hidden="true">✓</span>
      <div>
        <h3>Setup complete</h3>
        <p v-if="completedAt">{{ name }} is connected. Its test check-in arrived {{ formatDate(completedAt) }}, so there is nothing left to do here.</p>
        <p v-else>{{ name }} has checked in before, most recently {{ formatDate(connectedAt) }}. There is nothing left to set up.</p>
      </div>
    </div>
    <div class="actions">
      <a v-if="connectedAt" href="/dashboard" class="done">Done</a>
      <button type="button" :class="{ primary: !connectedAt }" :disabled="busy" @click="beginTest">{{ challenge ? 'Start a new test' : connectedAt ? 'Run a new test' : 'Start connection test' }}</button>
      <a v-if="!connectedAt" href="/dashboard">Finish later</a>
    </div>
    <div v-if="challenge" class="test-box">
      <h3>Send a real test heartbeat</h3>
      <p>Copy these instructions to your agent, then check the result here. The instructions don’t contain your key.</p>
      <details><summary>View test instructions</summary><code data-testid="connection-instructions" :data-challenge="challenge">{{ instructions }}</code></details>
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

  </section>
</template>

<style scoped>
.connection-step{max-width:1180px;margin:0;padding:clamp(18px,3vw,32px);border:1px solid var(--line-strong);border-radius:24px;background:#fff;color:var(--ink);overflow-wrap:anywhere}
.step-kicker{font-size:0.8rem;font-weight:850;color:var(--accent)}.connection-step h2{margin:0;font-size:clamp(1.3rem,3vw,1.9rem)}.connection-step p{line-height:1.55}.provider-field{display:grid;gap:6px;max-width:24rem;margin:1rem 0;color:var(--ink);font-weight:750}.provider-field select{min-height:44px;padding:8px;border:1px solid var(--line-strong);border-radius:10px;background:#fff;color:var(--ink);font:inherit}.connection-step a{color:var(--accent);font-weight:750}.actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:12px 0}.connection-step button{min-height:44px;padding:9px 14px;border:1px solid var(--line-strong);border-radius:10px;background:white;color:var(--accent);font:inherit;font-weight:750;cursor:pointer}.connection-step button.primary{background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink)}.connection-step button:disabled{opacity:.6;cursor:wait}.connection-step :focus-visible{outline:3px solid var(--accent);outline-offset:3px}.test-box{padding:14px;border:1px solid var(--line-strong);border-radius:14px;background:var(--tint)}.test-box h3{margin:0}.test-box code{display:block;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#fff;border-radius:8px}.complete{display:flex;gap:12px;align-items:flex-start;margin:14px 0;padding:14px 16px;border:1px solid #cfe6d4;border-radius:14px;background:#f2fbf4;color:#36583f}.complete h3{margin:0;color:#2f5a3b}.complete p{margin:4px 0 0}.complete-mark{display:grid;place-items:center;width:32px;height:32px;flex:0 0 auto;border-radius:999px;background:#4f9a63;color:#fff;font-weight:900}.connection-step a.done{display:inline-flex;align-items:center;min-height:44px;padding:9px 18px;border-radius:10px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);text-decoration:none}.evidence,.footnote{font-size:.85rem;color:var(--muted)}
</style>
