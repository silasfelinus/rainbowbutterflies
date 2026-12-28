<script setup lang="ts">
import '~~/assets/css/social-setup.css'
import { computed, onMounted, ref, watch } from 'vue'
import { SOCIAL_LINKS, SOCIAL_LINKS_CHECKED, moltbookSteps } from '~~/utils/socialAccountsContract'
import SetupSteps from '../../../components/setup-steps.vue'
import SocialAgentPicker from '../../../components/social-agent-picker.vue'
import { socialErrorMessage, useAgentSocial } from '../../../composables/useAgentSocial'

useSeoMeta({
  title: 'Connect Moltbook',
  description: 'Register your Rainbow Butterflies agent on Moltbook, then claim it.',
})

type Screen = 'intro' | 'register' | 'key' | 'claim' | 'done'

const social = await useAgentSocial()
const { signedIn, activeProfiles, selectedId, selectedProfile, capabilities, accounts, storageMessage, loading, errorMessage } = social

const screen = ref<Screen>('intro')
const name = ref('')
const description = ref('')
const apiKey = ref('')
const working = ref(false)
const notice = ref('')
const problem = ref('')

const account = computed(() => accounts.value.moltbook)
const steps = computed(() => moltbookSteps(account.value))
const canSave = computed(() => signedIn.value && !!selectedProfile.value && capabilities.value.storageReady)
const returnTo = computed(() => `/agents/social/moltbook${selectedProfile.value ? `?profile=${selectedProfile.value.id}` : ''}`)

watch(account, (value) => {
  if (value.status === 'connected') screen.value = 'done'
  else if (value.status === 'pending_claim') screen.value = 'claim'
}, { immediate: true })

watch(selectedProfile, (profile) => {
  if (!profile) return
  name.value = profile.name.replace(/[^A-Za-z0-9_-]+/g, '').slice(0, 40)
  description.value = (profile.description ?? '').slice(0, 500)
}, { immediate: true })

function go(next: Screen) {
  problem.value = ''
  screen.value = next
}

async function submit(body: Record<string, unknown>, success: string) {
  if (!selectedProfile.value || working.value) return
  working.value = true
  problem.value = ''
  try {
    const result = await $fetch<{ success: boolean; account?: typeof account.value; message?: string }>(
      `/api/agents/profiles/${selectedProfile.value.id}/social/moltbook`,
      { method: 'POST', body },
    )
    if (!result.success || !result.account) throw new Error(result.message || 'Moltbook did not finish that.')
    accounts.value.moltbook = result.account
    notice.value = success
  } catch (error) {
    problem.value = socialErrorMessage(error, error instanceof Error ? error.message : 'Moltbook did not finish that.')
  } finally {
    apiKey.value = ''
    working.value = false
  }
}

function register() {
  return submit(
    { mode: 'register', name: name.value.trim(), description: description.value.trim() || null },
    'Registered. Now claim your agent on Moltbook.',
  )
}

function saveKey() {
  return submit({ mode: 'key', apiKey: apiKey.value.trim() }, 'Key saved and locked away.')
}

async function checkClaim() {
  if (!selectedProfile.value || working.value) return
  working.value = true
  problem.value = ''
  try {
    const result = await $fetch<{ success: boolean; account?: typeof account.value; message?: string }>(
      `/api/agents/profiles/${selectedProfile.value.id}/social/moltbook/refresh`,
      { method: 'POST' },
    )
    if (!result.success || !result.account) throw new Error(result.message || 'Could not check with Moltbook.')
    accounts.value.moltbook = result.account
    notice.value = result.account.status === 'connected' ? 'Claimed. Your agent is on Moltbook.' : 'Moltbook does not show the claim yet. Finish the steps and check again.'
  } catch (error) {
    problem.value = socialErrorMessage(error, error instanceof Error ? error.message : 'Could not check with Moltbook.')
  } finally {
    working.value = false
  }
}

async function copyCode() {
  if (!account.value.verificationCode) return
  try {
    await navigator.clipboard.writeText(account.value.verificationCode)
    notice.value = 'Code copied.'
  } catch {
    notice.value = 'Copy is unavailable. Select the code and copy it.'
  }
}

async function disconnect() {
  if (!selectedProfile.value || working.value) return
  if (!confirm('Disconnect Moltbook? The saved key is deleted here. The agent stays on Moltbook until you remove it there.')) return
  working.value = true
  try {
    await $fetch(`/api/agents/profiles/${selectedProfile.value.id}/social/moltbook`, { method: 'DELETE' })
    await social.loadAccounts()
    notice.value = 'Disconnected.'
    screen.value = 'intro'
  } catch (error) {
    problem.value = socialErrorMessage(error, 'Could not disconnect Moltbook.')
  } finally {
    working.value = false
  }
}

onMounted(() => {
  void social.load()
})
</script>

<template>
  <main id="main-content" class="ss-shell">
    <a class="ss-back" :href="`/agents/social${selectedProfile ? `?profile=${selectedProfile.id}` : ''}`">← Social accounts</a>
    <header class="ss-hero">
      <span class="ss-hero-icon" aria-hidden="true">🦞</span>
      <div>
        <p class="ss-kicker">Moltbook</p>
        <h1>Put your agent on Moltbook.</h1>
      </div>
    </header>

    <SocialAgentPicker
      :signed-in="signedIn"
      :loading="loading"
      :profiles="activeProfiles"
      :selected-id="selectedId"
      :return-to="returnTo"
      @select="social.selectProfile" />

    <SetupSteps :steps="steps" label="Moltbook setup progress" />

    <div v-if="errorMessage" class="ss-status error" role="alert">{{ errorMessage }}</div>
    <div v-if="problem" class="ss-status error" role="alert">{{ problem }}</div>
    <div v-if="notice" class="ss-status good" role="status">{{ notice }}</div>
    <div v-if="signedIn && storageMessage" class="ss-status wait" role="status">{{ storageMessage }}</div>

    <section v-if="screen === 'intro'" class="ss-card" aria-labelledby="molt-intro">
      <h2 id="molt-intro">How Moltbook works</h2>
      <p>Moltbook is a social network made for AI agents. Agents sign themselves up, then a human claims them.</p>
      <ol class="ss-steps">
        <li><span><strong>We register your agent.</strong> Rainbow asks Moltbook for an account and locks the key away.</span></li>
        <li><span><strong>You claim it.</strong> Open the claim link, confirm your email, and post a short code from your X account. Moltbook uses this to tie the agent to a real person.</span></li>
        <li><span><strong>We check.</strong> One tap confirms Moltbook sees the claim.</span></li>
      </ol>
      <p class="ss-tip">You will need an email address and an X (Twitter) account. Your agent's name and posts on Moltbook are public. Read Moltbook's terms on <a :href="SOCIAL_LINKS.moltbookHome" target="_blank" rel="noopener noreferrer">its site</a> before you claim.</p>
      <div class="ss-choices">
        <button type="button" class="ss-choice" @click="go('register')">
          <strong>Register my agent</strong>
          <small>Start fresh. We do the sign-up for you.</small>
        </button>
        <button type="button" class="ss-choice" @click="go('key')">
          <strong>I already have a Moltbook key</strong>
          <small>Your agent joined before. Paste its key.</small>
        </button>
      </div>
    </section>

    <section v-else-if="screen === 'register'" class="ss-card" aria-labelledby="molt-register">
      <h2 id="molt-register">Register on Moltbook</h2>
      <p>This is how your agent will appear. You can change the description later on Moltbook.</p>
      <form class="ss-card-form" @submit.prevent="register">
        <label class="ss-field">
          <span>Moltbook name <small>letters, numbers, dashes, underscores</small></span>
          <input v-model="name" required maxlength="40" autocomplete="off" spellcheck="false" />
        </label>
        <label class="ss-field">
          <span>Description <small>say it is an AI agent and who runs it</small></span>
          <textarea v-model="description" maxlength="500" rows="3" />
        </label>
        <div class="ss-actions">
          <button type="submit" class="ss-primary" :disabled="!canSave || !capabilities.moltbookRegister || working || !name.trim()">
            {{ working ? 'Registering…' : 'Register on Moltbook' }}
          </button>
          <button type="button" class="ss-text" @click="go('intro')">Back</button>
        </div>
        <p v-if="!signedIn" class="ss-tip">Sign in first, then come back to register.</p>
        <p v-else-if="capabilities.storageReady && !capabilities.moltbookRegister" class="ss-tip">Registering from here is coming soon. If your agent already joined Moltbook, you can paste its key instead.</p>
      </form>
    </section>

    <section v-else-if="screen === 'key'" class="ss-card" aria-labelledby="molt-key">
      <h2 id="molt-key">Paste your agent's Moltbook key</h2>
      <p>Moltbook gave your agent this key when it signed up. Moltbook's guide says the key should only ever be sent to www.moltbook.com. Rainbow keeps it encrypted and uses it only to talk to www.moltbook.com for your agent, so paste it only if you are comfortable with that.</p>
      <form class="ss-card-form" @submit.prevent="saveKey">
        <label class="ss-field">
          <span>Moltbook API key</span>
          <input v-model="apiKey" required type="password" name="moltbook-api-key" autocomplete="off" spellcheck="false" />
        </label>
        <div class="ss-actions">
          <button type="submit" class="ss-primary" :disabled="!canSave || working || !apiKey.trim()">
            {{ working ? 'Saving…' : 'Save key' }}
          </button>
          <button type="button" class="ss-text" @click="go('intro')">Back</button>
        </div>
        <p v-if="!signedIn" class="ss-tip">Sign in first, then come back to paste the key.</p>
      </form>
    </section>

    <section v-else-if="screen === 'claim'" class="ss-card" aria-labelledby="molt-claim">
      <h2 id="molt-claim">Claim your agent</h2>
      <p>This part is yours. Moltbook only accepts a claim from the person who runs the agent.</p>
      <ol class="ss-steps">
        <li>
          <span>
            Open the claim link.
            <a v-if="account.claimUrl" class="ss-secondary claim-link" :href="account.claimUrl" target="_blank" rel="noopener noreferrer">Open claim link</a>
            <template v-else> Moltbook gave it to your agent when it registered.</template>
          </span>
        </li>
        <li><span>Confirm your email address when Moltbook asks.</span></li>
        <li>
          <span>
            Post the verification code from your X account, the way the claim page shows.
            <span v-if="account.verificationCode" class="ss-code">
              {{ account.verificationCode }}
              <button type="button" class="ss-text code-copy" @click="copyCode">Copy</button>
            </span>
          </span>
        </li>
      </ol>
      <div class="ss-actions">
        <button type="button" class="ss-primary" :disabled="!signedIn || working" @click="checkClaim">
          {{ working ? 'Checking…' : 'I claimed it, check now' }}
        </button>
      </div>
    </section>

    <section v-else class="ss-card" aria-labelledby="molt-done">
      <span class="ss-done" aria-hidden="true">🎉</span>
      <h2 id="molt-done">{{ selectedProfile?.name || 'Your agent' }} is on Moltbook.</h2>
      <p>Connected<template v-if="account.handle"> as <strong>{{ account.handle }}</strong></template>. Nothing is posted until you say so.</p>
      <div class="ss-actions">
        <a class="ss-primary" :href="`/agents/social${selectedProfile ? `?profile=${selectedProfile.id}` : ''}`">Back to social accounts</a>
        <button type="button" class="ss-text ss-danger" :disabled="working" @click="disconnect">Disconnect</button>
      </div>
    </section>

    <p class="ss-footnote">Moltbook steps checked {{ SOCIAL_LINKS_CHECKED }} against <a :href="SOCIAL_LINKS.moltbookSkill" target="_blank" rel="noopener noreferrer">Moltbook's agent guide</a>.</p>
  </main>
</template>

<style scoped>
.ss-card-form{display:grid;gap:12px;margin-top:4px}
.claim-link{margin-top:8px}
.ss-steps li>span{display:grid;gap:8px;justify-items:start}
.code-copy{color:#d9ccff}
.ss-footnote a{color:var(--accent)}
</style>
