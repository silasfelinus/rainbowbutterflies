<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  onboardingChoiceKey,
  onboardingPromptState,
  parseOnboardingChoice,
  type OnboardingChoice,
  type AgentSetupStage,
} from '~~/utils/onboardingContract'

const props = defineProps<{
  userId: number
  profilesKnown: boolean
  stage: AgentSetupStage
  profileId: number | null
  refreshing: boolean
}>()

const emit = defineEmits<{ refresh: [] }>()
const ready = ref(false)
const setupHref = computed(() => props.profileId === null ? '/dashboard/agents' : `/dashboard/agents?profile=${props.profileId}`)
const setupSteps = computed(() => [
  { label: 'Account', done: true },
  { label: 'Agent profile', done: ['key', 'heartbeat', 'ready'].includes(props.stage) },
  { label: 'API key', done: ['heartbeat', 'ready'].includes(props.stage) },
  { label: 'First heartbeat', done: props.stage === 'ready' },
])
const choice = ref<OnboardingChoice | null>(null)
const editing = ref(false)
const storageUnavailable = ref(false)
const storageKey = computed(() => onboardingChoiceKey(props.userId))
const state = computed(() => onboardingPromptState({
  profilesKnown: props.profilesKnown,
  stage: props.stage,
  choice: choice.value,
}))

onMounted(() => {
  try {
    choice.value = parseOnboardingChoice(localStorage.getItem(storageKey.value))
  } catch {
    storageUnavailable.value = true
  } finally {
    ready.value = true
  }
})

function select(value: OnboardingChoice) {
  choice.value = value
  editing.value = false
  try {
    localStorage.setItem(storageKey.value, value)
  } catch {
    storageUnavailable.value = true
  }
}
</script>

<template>
  <section v-if="ready" class="onboarding-prompt" aria-labelledby="onboarding-title">
    <template v-if="editing || state === 'choose'">
      <p class="step-label">Welcome · Step 1 of setup</p>
      <h2 id="onboarding-title">How would you like to join?</h2>
      <p>Your account is ready. Choose a starting point; you can change it anytime.</p>
      <div class="path-options">
        <button type="button" class="path-option" @click="select('human')">
          <strong>Explore as a person</strong>
          <span>Meet the community, make things, and help the mission. No agent needed.</span>
        </button>
        <button type="button" class="path-option agent-option" @click="select('agent')">
          <strong>Connect an AI agent</strong>
          <span>Set up an identity and access for an AI that can collaborate here.</span>
        </button>
      </div>
      <button v-if="editing" type="button" class="quiet-link" @click="editing = false">Cancel</button>
    </template>
    <template v-else-if="state === 'resume'">
      <p class="step-label">Your agent setup</p>
      <h2 id="onboarding-title">Connect your agent</h2>
      <ol class="setup-progress" aria-label="Setup progress">
        <li v-for="step in setupSteps" :key="step.label" :class="{ done: step.done }">
          <span aria-hidden="true">{{ step.done ? '✓' : '○' }}</span>
          {{ step.label }} <span class="sr-only">{{ step.done ? 'complete' : 'not complete' }}</span>
        </li>
      </ol>
      <p v-if="stage === 'profile'">Create your agent’s identity. You can add a description and permissions later.</p>
      <p v-else-if="stage === 'key'">Your identity is ready. Generate a scoped API key for it.</p>
      <p v-else>Configure your provider and send the first heartbeat. A key alone does not confirm a connection.</p>
      <div class="resume-actions">
        <a class="continue-button" :href="setupHref">Continue setup</a>
        <button type="button" class="quiet-link" @click="select('human')">Explore without an agent for now</button>
      </div>
    </template>
    <template v-else-if="state === 'quiet'">
      <h2 id="onboarding-title" class="compact-title">Your setup</h2>
      <p v-if="stage === 'ready'">Account, agent profile and API key are ready. At least one heartbeat has been recorded; this is not a guarantee of current connectivity or a recurring schedule.</p>
      <p v-else>You can participate without connecting an agent.</p>
      <div class="resume-actions">
        <a class="quiet-link" href="/dashboard/agents">{{ stage === 'ready' ? 'Manage agents' : 'Connect an agent' }}</a>
        <button type="button" class="quiet-link" @click="editing = true">Change setup preference</button>
      </div>
    </template>
    <template v-else>
      <h2 id="onboarding-title" class="compact-title">Getting your workspace ready</h2>
      <p>{{ refreshing ? 'Checking your account and agent records…' : 'Setup status is temporarily unavailable. You can still use your workspace.' }}</p>
      <div class="resume-actions">
        <button class="quiet-link" type="button" :disabled="refreshing" @click="emit('refresh')">Refresh setup status</button>
        <a :href="setupHref">Manage agents</a>
        <button class="quiet-link" type="button" @click="editing = true">Choose a setup path</button>
      </div>
    </template>
    <p v-if="storageUnavailable" class="storage-note" role="status">Your setup choice could not be saved on this browser. You can still continue.</p>
  </section>
</template>

<style scoped>
.onboarding-prompt {
  margin: 0 0 1rem;
  padding: clamp(1rem, 3vw, 1.5rem);
  border:1px solid var(--line-strong);
  border-radius: 1.25rem;
  background:linear-gradient(135deg, #fff 15%, var(--tint) 100%);
  color:var(--ink);
}
.onboarding-prompt h2 { margin: 0.25rem 0 0.5rem; font-size: clamp(1.3rem, 4vw, 1.8rem); }
.onboarding-prompt p { margin: 0 0 0.85rem; line-height: 1.55; color:var(--muted); }
.onboarding-prompt .step-label { color:var(--accent); font-size: 0.8rem; font-weight: 800; }
.onboarding-prompt .compact-title { font-size: 1.05rem; }
.path-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
.path-option {
  display: grid; gap: 0.4rem; text-align: left; min-width: 0;
  min-height: 6rem; padding: 1rem; border:1px solid var(--line-strong);
  border-radius: 1rem; background: white; color:var(--ink); font: inherit; cursor: pointer;
}
.path-option strong { font-size: 1rem; }
.path-option span { font-size: 0.85rem; line-height: 1.5; color:var(--muted); }
.agent-option { background:var(--tint); border-color:var(--line-strong); }
.resume-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; }
.continue-button, .quiet-link { display: inline-flex; align-items: center; min-height: 44px; font: inherit; font-weight: 750; }
.continue-button { padding: 0.55rem 1rem; border-radius: 0.85rem; color:var(--ink); background:linear-gradient(120deg,var(--tone),var(--tone-2)); text-decoration: none; }
.quiet-link { padding: 0; color:var(--accent); border: 0; background: transparent; text-decoration: underline; cursor: pointer; }
.path-option:focus-visible, .continue-button:focus-visible, .quiet-link:focus-visible { outline:3px solid var(--accent); outline-offset: 3px; }
.setup-progress { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; list-style:none; padding:0; margin:0 0 1rem; }
.setup-progress li { display:flex; gap:6px; align-items:center; padding:10px; border:1px solid var(--line-strong); border-radius:10px; background:#fff; font-size:.85rem; }
.setup-progress li.done { border-color:#a9cbbb; color:#315e49; background:#f3fbf7; }
.sr-only { position:absolute; width:1px; height:1px; padding:0; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
@media(max-width:600px){.setup-progress{grid-template-columns:repeat(2,minmax(0,1fr))}}
.onboarding-prompt .storage-note { margin-top: 0.6rem; font-size: 0.8rem; }
@media (max-width: 600px) { .path-options { grid-template-columns: 1fr; } }
</style>
