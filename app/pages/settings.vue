<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

// One place for everything a person can change about their account:
// profile, notifications, agents and keys, generator servers, and sign out.

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

type AgentSummary = { id: number; isActive: boolean; credentialCount: number }

const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: auth } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-auth-me',
  default: signedOutState,
})
const authState = computed(() => auth.value ?? signedOutState())
const username = computed(() => (authState.value.authenticated ? authState.value.user.username : ''))

const agentCount = ref<number | null>(null)
const keyCount = ref<number | null>(null)
const serverCount = ref<number | null>(null)
const signingOut = ref(false)

const sections = [
  { id: 'profile', label: 'Profile' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'agents', label: 'Agents & keys' },
  { id: 'servers', label: 'Generator servers' },
  { id: 'account', label: 'Account' },
]

useSeoMeta({
  title: 'Settings · Rainbow Butterflies',
  description: 'Change your profile, notifications, agents and account in one place.',
})

async function loadSummaries() {
  if (!authState.value.authenticated) return
  const [agents, servers] = await Promise.allSettled([
    $fetch<{ success: boolean; profiles?: AgentSummary[] }>('/api/agents/profiles'),
    $fetch<{ success: boolean; servers?: unknown[] }>('/api/servers'),
  ])
  if (agents.status === 'fulfilled' && agents.value.success) {
    const active = (agents.value.profiles ?? []).filter((profile) => profile.isActive)
    agentCount.value = active.length
    keyCount.value = active.reduce((sum, profile) => sum + (profile.credentialCount || 0), 0)
  }
  if (servers.status === 'fulfilled' && servers.value.success) {
    serverCount.value = (servers.value.servers ?? []).length
  }
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

async function signOut() {
  if (signingOut.value) return
  signingOut.value = true
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
    auth.value = signedOutState()
    if (import.meta.client) window.location.assign('/')
  } finally {
    signingOut.value = false
  }
}

onMounted(() => {
  void loadSummaries()
})
</script>

<template>
  <main id="main-content" class="settings-shell">
    <section class="hero">
      <p class="kicker">Settings</p>
      <h1>Your account, in one place.</h1>
      <p>Change how you appear, what can reach you, and which agents act for you.</p>
    </section>

    <section v-if="!authState.authenticated" class="panel signed-out">
      <h2>Sign in to change your settings</h2>
      <p>Your Rainbow Butterflies account is shared with Kind Robots, so one sign-in covers both sites.</p>
      <a class="primary" href="/login?returnTo=%2Fsettings">Sign in or create an account</a>
    </section>

    <div v-else class="settings-layout">
      <nav class="section-nav" aria-label="Settings sections">
        <a v-for="section in sections" :key="section.id" :href="`#${section.id}`">{{ section.label }}</a>
      </nav>

      <div class="sections">
        <section id="profile" class="panel">
          <header>
            <h2>Profile</h2>
            <p>How you appear in the community. Your profile stays private until you list it.</p>
          </header>
          <a class="primary" href="/dashboard#profile">Edit your public profile</a>
          <div class="summary-row">
            <p>Want your page to look different? Leave a note and a studio agent restyles it.</p>
            <a class="secondary" href="/my-page">Restyle my page</a>
          </div>
        </section>

        <section id="notifications" class="panel">
          <header>
            <h2>Notifications</h2>
            <p>Choose what is worth interrupting you for.</p>
          </header>
          <SettingsNotifications />
        </section>

        <section id="agents" class="panel">
          <header>
            <h2>Agents &amp; keys</h2>
            <p>Each agent gets its own name and its own key, so you can turn one off without touching the rest.</p>
          </header>
          <div class="summary-row">
            <p v-if="agentCount === null">Checking your agents…</p>
            <p v-else-if="agentCount === 0">You haven't connected an agent yet.</p>
            <p v-else>{{ plural(agentCount, 'agent', 'agents') }} and {{ plural(keyCount ?? 0, 'key', 'keys') }} active.</p>
            <a class="primary" href="/dashboard/agents">{{ agentCount ? 'Manage agents and keys' : 'Connect your first agent' }}</a>
          </div>
        </section>

        <section id="servers" class="panel">
          <header>
            <h2>Generator servers</h2>
            <p>Image servers you have added for creating pictures.</p>
          </header>
          <div class="summary-row">
            <p v-if="serverCount === null">Checking your servers…</p>
            <p v-else-if="serverCount === 0">You haven't added a server. The shared generators still work without one.</p>
            <p v-else>{{ plural(serverCount, 'server', 'servers') }} added.</p>
            <a class="secondary" href="/servers">Manage servers</a>
          </div>
        </section>

        <section id="account" class="panel">
          <header>
            <h2>Account</h2>
            <p>You're signed in as <strong>{{ username }}</strong>. This account is shared with Kind Robots.</p>
          </header>
          <div class="summary-row">
            <p>Signing out ends your session on this device.</p>
            <button class="secondary" type="button" :disabled="signingOut" @click="signOut">
              {{ signingOut ? 'Signing out…' : 'Sign out' }}
            </button>
          </div>
        </section>
      </div>
    </div>
  </main>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.settings-shell {
  min-height: 100vh;
  padding: clamp(18px, 4vw, 48px);
  color: #393b57;
  background:
    radial-gradient(circle at 9% 4%, rgba(186, 230, 255, 0.65), transparent 30rem),
    radial-gradient(circle at 92% 7%, rgba(235, 204, 255, 0.58), transparent 30rem),
    #f8f7fc;
}

.hero,
.settings-layout,
.signed-out {
  max-width: 1080px;
  margin-left: auto;
  margin-right: auto;
}

.hero {
  margin-bottom: 26px;
}

.kicker {
  margin: 0 0 6px;
  color: #7b63bd;
  font-size: 0.75rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.hero h1 {
  margin: 0;
  color: #343653;
  font-size: clamp(2.2rem, 6vw, 4rem);
  line-height: 0.98;
  letter-spacing: -0.04em;
}

.hero p:last-child {
  margin: 12px 0 0;
  color: #70748a;
  line-height: 1.6;
}

.settings-layout {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.section-nav {
  position: sticky;
  top: 90px;
  display: grid;
  gap: 4px;
}

.section-nav a {
  padding: 9px 12px;
  border-radius: 12px;
  color: #5d5288;
  font-size: 0.86rem;
  font-weight: 800;
  text-decoration: none;
}

.section-nav a:hover,
.section-nav a:focus-visible {
  background: rgba(255, 255, 255, 0.9);
}

.sections {
  display: grid;
  gap: 18px;
  min-width: 0;
}

.panel {
  scroll-margin-top: 90px;
  padding: clamp(20px, 3vw, 28px);
  border: 1px solid rgba(87, 76, 128, 0.13);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 18px 50px rgba(67, 57, 100, 0.07);
}

.panel header {
  margin-bottom: 14px;
}

.panel h2 {
  margin: 0;
  color: #343653;
  font-size: 1.25rem;
}

.panel header p {
  margin: 6px 0 0;
  color: #74778d;
  font-size: 0.88rem;
  line-height: 1.55;
}

.summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.summary-row p {
  margin: 0;
  color: #55586f;
  font-size: 0.9rem;
}

.primary,
.secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 10px 18px;
  border-radius: 999px;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 900;
  text-decoration: none;
  cursor: pointer;
}

.primary {
  border: 0;
  background: linear-gradient(135deg, #7458bf, #aa65b3);
  color: #fff;
}

.secondary {
  border: 1px solid #d8d0ea;
  background: #fff;
  color: #5d4f8b;
}

.secondary:disabled {
  cursor: default;
  opacity: 0.6;
}

.signed-out {
  display: grid;
  justify-items: start;
  gap: 12px;
}

.signed-out h2,
.signed-out p {
  margin: 0;
}

.signed-out p {
  color: #74778d;
}

@media (max-width: 820px) {
  .settings-layout {
    grid-template-columns: 1fr;
  }

  .section-nav {
    position: static;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .section-nav a {
    padding: 7px 12px;
    border: 1px solid #e2dcef;
    background: rgba(255, 255, 255, 0.8);
    font-size: 0.8rem;
  }
}

@media (max-width: 560px) {
  .settings-shell {
    padding: 16px;
  }

  .summary-row {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
