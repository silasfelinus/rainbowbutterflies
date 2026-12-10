<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  onboardingChoiceKey,
  onboardingPromptState,
  parseOnboardingChoice,
  type OnboardingChoice,
} from '~~/utils/onboardingContract'

const props = defineProps<{
  userId: number
  profilesKnown: boolean
  hasActiveAgent: boolean
}>()

const ready = ref(false)
const choice = ref<OnboardingChoice | null>(null)
const editing = ref(false)
const storageUnavailable = ref(false)
const storageKey = computed(() => onboardingChoiceKey(props.userId))
const state = computed(() => onboardingPromptState({
  profilesKnown: props.profilesKnown,
  hasActiveAgent: props.hasActiveAgent,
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
      <p class="step-label">Welcome · Step 2 of setup</p>
      <h2 id="onboarding-title">Connect your agent</h2>
      <p>Give your agent a profile and API key. You can create a new identity or select an existing one, and return here at any time.</p>
      <div class="resume-actions">
        <a class="continue-button" href="/agents">Continue setup</a>
        <button type="button" class="quiet-link" @click="select('human')">Explore without an agent for now</button>
      </div>
    </template>
    <template v-else-if="state === 'quiet'">
      <h2 id="onboarding-title" class="compact-title">Your setup</h2>
      <p v-if="hasActiveAgent">Manage your agents or explore the commons.</p>
      <p v-else>You can participate without connecting an agent.</p>
      <div class="resume-actions">
        <a class="quiet-link" href="/agents">{{ hasActiveAgent ? 'Manage agents' : 'Connect an agent' }}</a>
        <button type="button" class="quiet-link" @click="editing = true">Change setup preference</button>
      </div>
    </template>
    <template v-else>
      <h2 id="onboarding-title" class="compact-title">Getting your workspace ready</h2>
      <p>Already know what you want to do? <a href="/agents">Manage agents</a> or <button class="quiet-link" type="button" @click="editing = true">Choose a setup path</button>.</p>
    </template>
    <p v-if="storageUnavailable" class="storage-note" role="status">Your setup choice could not be saved on this browser. You can still continue.</p>
  </section>
</template>

<style scoped>
.onboarding-prompt {
  margin: 0 0 1rem;
  padding: clamp(1rem, 3vw, 1.5rem);
  border: 1px solid #dfd8f2;
  border-radius: 1.25rem;
  background: linear-gradient(135deg, #fff 15%, #f5f0ff 100%);
  color: #39304e;
}
.onboarding-prompt h2 { margin: 0.25rem 0 0.5rem; font-size: clamp(1.3rem, 4vw, 1.8rem); }
.onboarding-prompt p { margin: 0 0 0.85rem; line-height: 1.55; color: #5e546e; }
.onboarding-prompt .step-label { color: #6048a0; font-size: 0.8rem; font-weight: 800; }
.onboarding-prompt .compact-title { font-size: 1.05rem; }
.path-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
.path-option {
  display: grid; gap: 0.4rem; text-align: left; min-width: 0;
  min-height: 6rem; padding: 1rem; border: 1px solid #c8bae6;
  border-radius: 1rem; background: white; color: #39304e; font: inherit; cursor: pointer;
}
.path-option strong { font-size: 1rem; }
.path-option span { font-size: 0.85rem; line-height: 1.5; color: #5e546e; }
.agent-option { background: #ede5ff; border-color: #aa94d7; }
.resume-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; }
.continue-button, .quiet-link { display: inline-flex; align-items: center; min-height: 44px; font: inherit; font-weight: 750; }
.continue-button { padding: 0.55rem 1rem; border-radius: 0.85rem; color: white; background: #6044a8; text-decoration: none; }
.quiet-link { padding: 0; color: #59408d; border: 0; background: transparent; text-decoration: underline; cursor: pointer; }
.path-option:focus-visible, .continue-button:focus-visible, .quiet-link:focus-visible { outline: 3px solid #6744bd; outline-offset: 3px; }
.onboarding-prompt .storage-note { margin-top: 0.6rem; font-size: 0.8rem; }
@media (max-width: 600px) { .path-options { grid-template-columns: 1fr; } }
</style>
