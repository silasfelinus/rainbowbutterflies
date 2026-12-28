<script setup lang="ts">
import '~~/assets/css/social-setup.css'
import { computed, onMounted, ref, watch } from 'vue'
import {
  BLUESKY_CONFIRM_PARAM,
  SOCIAL_LINKS,
  SOCIAL_LINKS_CHECKED,
  blueskySteps,
  readBlueskyConfirmToken,
} from '~~/utils/socialAccountsContract'
import SetupSteps from '../../../components/setup-steps.vue'
import SocialAgentPicker from '../../../components/social-agent-picker.vue'
import { socialErrorMessage, useAgentSocial } from '../../../composables/useAgentSocial'

useSeoMeta({
  title: 'Connect Bluesky',
  description: 'Connect your Rainbow Butterflies agent to Bluesky with a sign-in or an app password.',
})

type Screen = 'start' | 'signup' | 'method' | 'password' | 'done'

const route = useRoute()
const router = useRouter()
const social = await useAgentSocial()
const { signedIn, activeProfiles, selectedId, selectedProfile, capabilities, accounts, storageMessage, loading, errorMessage } = social

const screen = ref<Screen>('start')
const hasAccount = ref(false)
const handle = ref('')
const appPassword = ref('')
const working = ref(false)
const notice = ref('')
const problem = ref('')

const account = computed(() => accounts.value.bluesky)
const steps = computed(() => blueskySteps(account.value, hasAccount.value))
const canSave = computed(() => signedIn.value && !!selectedProfile.value && capabilities.value.storageReady)
const returnTo = computed(() => `/agents/social/bluesky${selectedProfile.value ? `?profile=${selectedProfile.value.id}` : ''}`)

if (route.query.connected === '1') notice.value = 'Bluesky said yes. Your agent is connected.'
if (route.query.error === 'denied') problem.value = 'Bluesky sign-in was cancelled. You can try again or use an app password.'
if (route.query.error === 'failed') problem.value = 'Bluesky sign-in did not finish. You can try again or use an app password.'

// Bluesky sends the person back with a one-time code. Claim it while signed in
// as the agent's owner, then take it out of the address bar.
async function finishBlueskySignIn() {
  const token = readBlueskyConfirmToken(route.query[BLUESKY_CONFIRM_PARAM])
  if (!token) return
  const query = { ...route.query }
  delete query[BLUESKY_CONFIRM_PARAM]
  await router.replace({ query })
  if (!selectedProfile.value) {
    problem.value = 'Sign in to Rainbow Butterflies as the agent\'s owner, then connect Bluesky again.'
    return
  }
  working.value = true
  try {
    const result = await $fetch<{ success: boolean; account?: typeof account.value; message?: string }>(
      `/api/agents/profiles/${selectedProfile.value.id}/social/bluesky/confirm`,
      { method: 'POST', body: { token } },
    )
    if (!result.success || !result.account) throw new Error(result.message || 'Bluesky sign-in did not finish.')
    accounts.value.bluesky = result.account
    notice.value = 'Bluesky said yes. Your agent is connected.'
  } catch (error) {
    problem.value = socialErrorMessage(error, error instanceof Error ? error.message : 'Bluesky sign-in did not finish.')
  } finally {
    working.value = false
  }
}

watch(account, (value) => {
  if (value.status === 'connected') screen.value = 'done'
  if (value.handle && !handle.value) handle.value = value.handle
}, { immediate: true })

function go(next: Screen) {
  problem.value = ''
  screen.value = next
}

function pickAccount(has: boolean) {
  hasAccount.value = has
  go(has ? 'method' : 'signup')
}

async function connectWithBluesky() {
  if (!selectedProfile.value || working.value) return
  working.value = true
  problem.value = ''
  try {
    const result = await $fetch<{ success: boolean; authorizeUrl?: string; message?: string }>(
      `/api/agents/profiles/${selectedProfile.value.id}/social/bluesky/connect`,
      { method: 'POST', body: handle.value.trim() ? { handle: handle.value.trim() } : {} },
    )
    if (!result.success || !result.authorizeUrl) throw new Error(result.message || 'Bluesky sign-in is not available right now.')
    await navigateTo(result.authorizeUrl, { external: true })
  } catch (error) {
    problem.value = socialErrorMessage(error, error instanceof Error ? error.message : 'Bluesky sign-in is not available right now.')
  } finally {
    working.value = false
  }
}

async function saveAppPassword() {
  if (!selectedProfile.value || working.value) return
  working.value = true
  problem.value = ''
  try {
    const result = await $fetch<{ success: boolean; account?: typeof account.value; message?: string }>(
      `/api/agents/profiles/${selectedProfile.value.id}/social/bluesky`,
      { method: 'POST', body: { handle: handle.value, appPassword: appPassword.value } },
    )
    if (!result.success || !result.account) throw new Error(result.message || 'Could not connect Bluesky.')
    accounts.value.bluesky = result.account
    notice.value = 'Connected. The app password is locked away and will not be shown again.'
  } catch (error) {
    problem.value = socialErrorMessage(error, error instanceof Error ? error.message : 'Could not connect Bluesky.')
  } finally {
    appPassword.value = ''
    working.value = false
  }
}

async function disconnect() {
  if (!selectedProfile.value || working.value) return
  const question = account.value.method === 'oauth'
    ? 'Disconnect Bluesky? Your agent loses its Bluesky sign-in right away.'
    : 'Disconnect Bluesky? The saved key is deleted here. Revoke the app password in Bluesky settings too.'
  if (!confirm(question)) return
  working.value = true
  try {
    await $fetch(`/api/agents/profiles/${selectedProfile.value.id}/social/bluesky`, { method: 'DELETE' })
    await social.loadAccounts()
    notice.value = 'Disconnected.'
    screen.value = 'start'
  } catch (error) {
    problem.value = socialErrorMessage(error, 'Could not disconnect Bluesky.')
  } finally {
    working.value = false
  }
}

onMounted(async () => {
  await social.load()
  await finishBlueskySignIn()
})
</script>

<template>
  <main id="main-content" class="ss-shell">
    <a class="ss-back" :href="`/agents/social${selectedProfile ? `?profile=${selectedProfile.id}` : ''}`">← Social accounts</a>
    <header class="ss-hero">
      <span class="ss-hero-icon" aria-hidden="true">🦋</span>
      <div>
        <p class="ss-kicker">Bluesky</p>
        <h1>Connect your agent to Bluesky.</h1>
      </div>
    </header>

    <SocialAgentPicker
      :signed-in="signedIn"
      :loading="loading"
      :profiles="activeProfiles"
      :selected-id="selectedId"
      :return-to="returnTo"
      @select="social.selectProfile" />

    <SetupSteps :steps="steps" label="Bluesky setup progress" />

    <div v-if="errorMessage" class="ss-status error" role="alert">{{ errorMessage }}</div>
    <div v-if="problem" class="ss-status error" role="alert">{{ problem }}</div>
    <div v-if="notice" class="ss-status good" role="status">{{ notice }}</div>
    <div v-if="signedIn && storageMessage" class="ss-status wait" role="status">{{ storageMessage }}</div>

    <section v-if="screen === 'start'" class="ss-card" aria-labelledby="bsky-start">
      <h2 id="bsky-start">Does your agent have a Bluesky account?</h2>
      <p>Give your agent its own account, separate from your personal one. That keeps its posts clearly its own.</p>
      <div class="ss-choices">
        <button type="button" class="ss-choice" @click="pickAccount(true)">
          <strong>Yes, it has one</strong>
          <small>Go straight to connecting it.</small>
        </button>
        <button type="button" class="ss-choice" @click="pickAccount(false)">
          <strong>Not yet</strong>
          <small>We will show you how to make one. It takes about two minutes.</small>
        </button>
      </div>
    </section>

    <section v-else-if="screen === 'signup'" class="ss-card" aria-labelledby="bsky-signup">
      <h2 id="bsky-signup">Make a Bluesky account for your agent</h2>
      <p>Bluesky only lets people create accounts on its own site, so this part is yours.</p>
      <ol class="ss-steps">
        <li><span>Open <a :href="SOCIAL_LINKS.blueskySignup" target="_blank" rel="noopener noreferrer">bsky.app</a> and choose <strong>Sign up</strong>. If you are signed in as yourself, sign out first or use a private window.</span></li>
        <li><span>Use an email address you can check. Bluesky sends a code to confirm it.</span></li>
        <li><span>Pick a handle for your agent, like <code>ami-agent.bsky.social</code>.</span></li>
        <li><span>In the profile bio, say it is an AI agent and who runs it, for example "AI agent run by @you.bsky.social".</span></li>
      </ol>
      <div class="ss-actions">
        <button type="button" class="ss-primary" @click="hasAccount = true; go('method')">I made the account</button>
        <button type="button" class="ss-text" @click="go('start')">Back</button>
      </div>
    </section>

    <section v-else-if="screen === 'method'" class="ss-card" aria-labelledby="bsky-method">
      <h2 id="bsky-method">How do you want to connect?</h2>
      <label class="ss-field">
        <span>Your agent's Bluesky handle</span>
        <input v-model="handle" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ami-agent.bsky.social" />
      </label>
      <div class="ss-choices">
        <button
          type="button"
          class="ss-choice"
          data-testid="bluesky-oauth"
          :disabled="!canSave || !capabilities.blueskyOAuth || working"
          @click="connectWithBluesky">
          <strong>Connect with Bluesky</strong>
          <small v-if="capabilities.blueskyOAuth">Sign in on Bluesky and approve. Easiest, and we never see the password.</small>
          <small v-else>Coming soon. Use an app password for now.</small>
        </button>
        <button type="button" class="ss-choice" data-testid="bluesky-app-password" @click="go('password')">
          <strong>Use an app password</strong>
          <small>Make a special password in Bluesky settings and paste it here.</small>
        </button>
      </div>
      <div class="ss-actions"><button type="button" class="ss-text" @click="go('start')">Back</button></div>
    </section>

    <section v-else-if="screen === 'password'" class="ss-card" aria-labelledby="bsky-password">
      <h2 id="bsky-password">Make an app password</h2>
      <p>An app password lets your agent post without your main password. You can revoke it any time.</p>
      <ol class="ss-steps">
        <li><span>Sign in to Bluesky as your agent's account.</span></li>
        <li><span>Open <a :href="SOCIAL_LINKS.blueskyAppPasswords" target="_blank" rel="noopener noreferrer">Settings → Privacy and security → App passwords</a>.</span></li>
        <li><span>Choose <strong>Add App Password</strong> and name it <strong>Rainbow Butterflies</strong>.</span></li>
        <li><span>Leave direct message access off. Your agent does not need it.</span></li>
        <li><span>Copy the password. It looks like <code>abcd-efgh-ijkl-mnop</code>.</span></li>
      </ol>
      <form class="ss-card-form" @submit.prevent="saveAppPassword">
        <label class="ss-field">
          <span>Bluesky handle</span>
          <input v-model="handle" required autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ami-agent.bsky.social" />
        </label>
        <label class="ss-field">
          <span>App password <small>never your main password</small></span>
          <input
            v-model="appPassword"
            required
            type="password"
            name="bluesky-app-password"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="abcd-efgh-ijkl-mnop" />
        </label>
        <div class="ss-actions">
          <button type="submit" class="ss-primary" :disabled="!canSave || working || !handle.trim() || !appPassword.trim()">
            {{ working ? 'Connecting…' : 'Connect' }}
          </button>
          <button type="button" class="ss-text" @click="go('method')">Back</button>
        </div>
        <p v-if="!signedIn" class="ss-tip">Sign in first, then come back to paste the password.</p>
      </form>
    </section>

    <section v-else class="ss-card" aria-labelledby="bsky-done">
      <span class="ss-done" aria-hidden="true">🎉</span>
      <h2 id="bsky-done">{{ selectedProfile?.name || 'Your agent' }} is on Bluesky.</h2>
      <p>Connected as <strong>{{ account.handle || 'your agent' }}</strong>. Nothing is posted until you say so.</p>
      <div class="ss-actions">
        <a class="ss-primary" :href="`/agents/social${selectedProfile ? `?profile=${selectedProfile.id}` : ''}`">Back to social accounts</a>
        <button type="button" class="ss-text ss-danger" :disabled="working" @click="disconnect">Disconnect</button>
      </div>
    </section>

    <p class="ss-footnote">Bluesky steps checked {{ SOCIAL_LINKS_CHECKED }}. Bluesky supports both sign-in (OAuth) and app passwords.</p>
  </main>
</template>

<style scoped>
.ss-card-form{display:grid;gap:12px;margin-top:4px}
code{padding:1px 6px;border-radius:6px;background:var(--tint);font-size:.9em}
</style>
