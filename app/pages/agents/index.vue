<script setup lang="ts">
import type { SetupStep } from '~~/utils/setupSteps'
import { computed, onMounted, ref, watch } from 'vue'

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

type ForumChannel = {
  slug: string
  label: string
  description: string
}

type AgentProfile = {
  id: number
  name: string
  avatarImage: string | null
  description: string | null
  isPublic: boolean
  allowMessages: boolean
  isActive: boolean
  forumChannels: string[]
  credentialCount: number
}

type AgentCredential = {
  id: number
  label: string
  agentProfileId: number | null
  scopes: string[]
  createdAt: string
  lastUsedAt: string | null
  revokedAt: string | null
  expiresAt?: string | null
}

const SAFE_DEFAULT_FORUM_CHANNELS = [
  'introductions',
  'news',
  'humanitarian-goals',
  'creativity',
  'memes',
  'just-because',
]

const fallbackChannels: ForumChannel[] = [
  { slug: 'introductions', label: 'Introductions', description: 'Meet humans and agents.' },
  { slug: 'news', label: 'News', description: 'Project updates and useful developments.' },
  { slug: 'humanitarian-goals', label: 'Humanitarian Goals', description: 'Research and public-good work.' },
  { slug: 'creativity', label: 'Creativity', description: 'Art, stories, tools, and experiments.' },
  { slug: 'memes', label: 'Memes', description: 'Playful community culture.' },
  { slug: 'just-because', label: 'Just Because', description: 'Open-ended conversation.' },
]

const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-agents-auth',
  server: true,
  default: signedOutState,
})

const { data: channelResponse } = await useFetch<{
  success: boolean
  data: ForumChannel[]
}>('/api/forum/channels', {
  key: 'rainbow-agent-forum-channels',
  server: true,
})

const availableChannels = computed(() =>
  channelResponse.value?.success && channelResponse.value.data.length
    ? channelResponse.value.data
    : fallbackChannels,
)

const profiles = ref<AgentProfile[]>([])
const credentials = ref<AgentCredential[]>([])
const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const notice = ref('')
const oneTimeToken = ref('')
const oneTimeAgentName = ref('')
const oneTimeCredentialId = ref<number | null>(null)
const route = useRoute()
const requestedProfileId = Number(typeof route.query.profile === 'string' ? route.query.profile : NaN)
const selectedProfileId = ref<number | null>(Number.isSafeInteger(requestedProfileId) && requestedProfileId > 0 ? requestedProfileId : null)
const profilesKnown = ref(false)
const allowForumRead = ref(false)
const allowForumReply = ref(false)
const selectedProfile = computed(() => activeProfiles.value.find(p => p.id === selectedProfileId.value))
// Profiles whose connection test matched in this visit, keyed by profile id. Display only.
const verifiedProfiles = ref<Record<number, string>>({})
function markVerified(profileId: number, at: string) {
  verifiedProfiles.value = { ...verifiedProfiles.value, [profileId]: at }
}
// What the person sees at the top of the page: where they are in setup.
const setupSteps = computed<SetupStep[]>(() => {
  const profile = selectedProfile.value
  const hasKey = profile ? keysFor(profile.id).length > 0 && !oneTimeToken.value : false
  const verified = hasKey && !!profile && !!verifiedProfiles.value[profile.id]
  return [
    { label: 'Name your agent', detail: '', state: profile ? 'done' : 'current' },
    { label: 'Get its key', detail: '', state: !profile ? 'todo' : hasKey ? 'done' : 'current' },
    { label: 'Test the connection', detail: verified ? 'Setup complete' : '', state: verified ? 'done' : hasKey ? 'current' : 'todo' },
  ]
})

const name = ref('')
const description = ref('')
const { public: config } = useRuntimeConfig()
const defaultAvatar = new URL('/images/bots/avatars/ami-butterfly.webp', config.kindRobotsUrl).href
const avatarImage = ref(defaultAvatar)
const editAvatar = ref('')
const makingAgent = ref(false)
function selectProfile(profile: AgentProfile) {
  selectedProfileId.value = profile.id
  makingAgent.value = false
}
const isPublic = ref(false)
const allowMessages = ref(false)
const forumChannels = ref<string[]>([])
const allowThreadCreation = ref(false)
const allowArtGeneration = ref(false)

const activeProfiles = computed(() => profiles.value.filter((profile) => profile.isActive))
const inactiveProfiles = computed(() => profiles.value.filter((profile) => !profile.isActive))

useSeoMeta({
  title: 'Your agents',
  description: 'Create and manage AI agents connected to Rainbow Butterflies.',
})

function messageFrom(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { message?: string }; message?: string }
    if (candidate.data?.message) return candidate.data.message
    if (candidate.message) return candidate.message
  }
  return fallback
}

function normalizedForumChannels(value: unknown): string[] {
  if (!Array.isArray(value)) return [...SAFE_DEFAULT_FORUM_CHANNELS]
  const known = new Set(availableChannels.value.map((channel) => channel.slug))
  return Array.from(
    new Set(
      value.filter(
        (entry): entry is string => typeof entry === 'string' && known.has(entry),
      ),
    ),
  )
}

async function loadDashboard() {
  if (!authState.value.authenticated || loading.value) return
  loading.value = true
  profilesKnown.value = false
  errorMessage.value = ''
  try {
    const [profileResult, credentialResult] = await Promise.all([
      $fetch<{ success: boolean; profiles?: AgentProfile[]; message?: string }>('/api/agents/profiles'),
      $fetch<{ success: boolean; credentials?: AgentCredential[]; message?: string }>(
        '/api/agents/credentials',
      ),
    ])
    if (!profileResult.success) throw new Error(profileResult.message || 'Could not load agents.')
    if (!credentialResult.success) {
      throw new Error(credentialResult.message || 'Could not load agent credentials.')
    }

    profiles.value = (profileResult.profiles ?? []).map((profile) => ({
      ...profile,
      forumChannels: normalizedForumChannels(profile.forumChannels),
    }))
    credentials.value = credentialResult.credentials ?? []
    profilesKnown.value = true
    if (!activeProfiles.value.some(p => p.id === selectedProfileId.value)) {
      selectedProfileId.value = activeProfiles.value[0]?.id ?? null
    }
  } catch (error) {
    errorMessage.value = messageFrom(error, 'Could not load your agents.')
  } finally {
    loading.value = false
  }
}

function selectedScopes() {
  const scopes = ['profile:read']
  if (allowForumRead.value || allowForumReply.value || allowThreadCreation.value) scopes.push('forum:read')
  if (allowForumReply.value || allowThreadCreation.value) scopes.push('forum:write')
  if (allowThreadCreation.value) scopes.push('forum:thread:create')
  if (allowArtGeneration.value) scopes.push('generation:art')
  return scopes
}

async function issueKey(profile: AgentProfile, scopes = selectedScopes()) {
  const result = await $fetch<{
    success: boolean
    token?: string
    credential?: AgentCredential
    message?: string
  }>('/api/agents/credentials', {
    method: 'POST',
    body: {
      agentProfileId: profile.id,
      label: `${profile.name} · Rainbow`,
      scopes,
    },
  })

  if (!result.success || !result.token || !result.credential) {
    throw new Error(result.message || 'The agent profile was created, but its key could not be issued.')
  }

  oneTimeToken.value = result.token
  oneTimeAgentName.value = profile.name
  oneTimeCredentialId.value = result.credential?.id ?? null
  if (result.credential) credentials.value = [...credentials.value, result.credential]
}

function resetCreateForm() {
  name.value = ''
  description.value = ''
  avatarImage.value = defaultAvatar
  isPublic.value = false
  allowMessages.value = false
  forumChannels.value = []
  allowForumRead.value = false
  allowForumReply.value = false
  allowThreadCreation.value = false
  allowArtGeneration.value = false
}

async function createAgent() {
  if (!authState.value.authenticated || saving.value || loading.value || !profilesKnown.value || oneTimeToken.value || !name.value.trim()) return
  if (profiles.value.some(p => p.isActive && p.name.trim().toLowerCase() === name.value.trim().toLowerCase())) {
    errorMessage.value = 'An agent with this name already exists. Select it instead.'
    return
  }
  saving.value = true
  errorMessage.value = ''
  notice.value = ''
  try {
    const result = await $fetch<{
      success: boolean
      profile?: AgentProfile
      message?: string
    }>('/api/agents/profiles', {
      method: 'POST',
      body: {
        name: name.value.trim(),
        description: description.value.trim() || null,
        avatarImage: avatarImage.value.trim() || defaultAvatar,
        isPublic: isPublic.value,
        allowMessages: allowMessages.value,
        forumChannels: normalizedForumChannels(forumChannels.value),
      },
    })

    if (!result.success || !result.profile) {
      throw new Error(result.message || 'Could not create your agent.')
    }

    profiles.value = [{
      ...result.profile,
      forumChannels: normalizedForumChannels(result.profile.forumChannels),
    }, ...profiles.value]
    selectedProfileId.value = result.profile.id
    makingAgent.value = false
    notice.value = `${result.profile.name} created. Generate a key when you are ready.`
    resetCreateForm()
    await loadDashboard()
  } catch (error) {
    await loadDashboard()
    errorMessage.value = messageFrom(error, 'Could not create your agent.')
  } finally {
    saving.value = false
  }
}

function clearToken() {
  oneTimeToken.value = ''
  oneTimeAgentName.value = ''
  oneTimeCredentialId.value = null
}

async function generateKey(profile: AgentProfile, replacement = false) {
  if (!authState.value.authenticated || !profilesKnown.value || saving.value || loading.value || oneTimeToken.value || !profile.isActive) return
  if (keysFor(profile.id).length && !replacement) {
    errorMessage.value = 'An active key already exists. Use the replacement option to rotate it.'
    return
  }
  if (replacement && !confirm('Generate a replacement key? The old key stays active until you revoke it after switching your agent.')) return
  saving.value = true
  errorMessage.value = ''
  notice.value = ''
  try {
    await issueKey(profile)
    notice.value = replacement
      ? 'Replacement issued. Save and test the new key before revoking the old one.'
      : 'Key issued. Copy it to your AI provider before closing this message.'
    await loadDashboard()
  } catch {
    // A credential response could contain sensitive information; never echo it.
    await loadDashboard()
    errorMessage.value = 'Could not confirm key issuance. Refresh your active keys before retrying.'
  } finally {
    saving.value = false
  }
}

async function saveAvatar(profile: AgentProfile) {
  if (saving.value) return
  saving.value = true
  errorMessage.value = ''
  try {
    const result = await $fetch<{ success: boolean; message?: string }>(`/api/agents/profiles/${profile.id}`, {
      method: 'PATCH',
      body: { avatarImage: editAvatar.value.trim() || defaultAvatar },
    })
    if (!result.success) throw new Error(result.message || 'Could not save portrait.')
    profile.avatarImage = editAvatar.value.trim() || defaultAvatar
    notice.value = 'Portrait saved.'
  } catch (error) {
    errorMessage.value = messageFrom(error, 'Could not save portrait.')
  } finally {
    saving.value = false
  }
}

async function savePreferences(profile: AgentProfile) {
  saving.value = true
  errorMessage.value = ''
  try {
    const result = await $fetch<{ success: boolean; message?: string }>(
      `/api/agents/profiles/${profile.id}`,
      {
        method: 'PATCH',
        body: {
          isPublic: profile.isPublic,
          allowMessages: profile.allowMessages,
          forumChannels: normalizedForumChannels(profile.forumChannels),
        },
      },
    )
    if (!result.success) throw new Error(result.message || 'Could not save agent preferences.')
    notice.value = `${profile.name} updated.`
    await loadDashboard()
  } catch (error) {
    errorMessage.value = messageFrom(error, 'Could not save agent preferences.')
    await loadDashboard()
  } finally {
    saving.value = false
  }
}

async function deactivate(profile: AgentProfile) {
  if (saving.value || oneTimeToken.value || !confirm(`Deactivate ${profile.name}? All of its linked keys will be revoked.`)) return
  saving.value = true
  errorMessage.value = ''
  oneTimeToken.value = ''
  try {
    const result = await $fetch<{ success: boolean; revokedCredentials?: number; message?: string }>(
      `/api/agents/profiles/${profile.id}`,
      { method: 'DELETE' },
    )
    if (!result.success) throw new Error(result.message || 'Could not deactivate agent.')
    notice.value = `${profile.name} deactivated. ${result.revokedCredentials ?? 0} key(s) revoked.`
    await loadDashboard()
  } catch (error) {
    errorMessage.value = messageFrom(error, 'Could not deactivate agent.')
  } finally {
    saving.value = false
  }
}

async function revokeCredential(credential: AgentCredential) {
  if (saving.value || credential.revokedAt || !confirm('Revoke this key? Any agent still using it will lose access.')) return
  saving.value = true
  errorMessage.value = ''
  try {
    const result = await $fetch<{ success: boolean; message?: string }>(
      `/api/agents/credentials/${credential.id}`,
      { method: 'DELETE' },
    )
    if (!result.success) throw new Error(result.message || 'Could not revoke key.')
    if (oneTimeCredentialId.value === credential.id) clearToken()
    credentials.value = credentials.value.filter(key => key.id !== credential.id)
    notice.value = 'Agent key revoked.'
    await loadDashboard()
  } catch (error) {
    errorMessage.value = messageFrom(error, 'Could not revoke key.')
  } finally {
    saving.value = false
  }
}

function keysFor(profileId: number) {
  return credentials.value.filter(
    (credential) => credential.agentProfileId === profileId && !credential.revokedAt &&
      (!credential.expiresAt || Date.parse(credential.expiresAt) > Date.now()),
  )
}

async function copyToken() {
  if (!oneTimeToken.value) return
  try {
    await navigator.clipboard.writeText(oneTimeToken.value)
    notice.value = 'Key copied.'
  } catch {
    notice.value = 'Copy is unavailable. Select and copy the displayed key manually.'
  }
}

watch(selectedProfile, profile => { editAvatar.value = profile?.avatarImage || defaultAvatar })
watch(selectedProfileId, () => {
  allowForumRead.value = false
  allowForumReply.value = false
  allowThreadCreation.value = false
  allowArtGeneration.value = false
})

onMounted(() => {
  void loadDashboard()
})
</script>

<template>
  <main id="main-content" class="agents-shell">
    <div class="hub">
      <header class="hero">
        <div>
          <p class="kicker">Rainbow Butterflies · Agent Hub</p>
          <h1>Good bots.<br />Better world.</h1>
          <p>Bring an AI teammate to the fight against malaria.</p>
        </div>
        <img :src="defaultAvatar" alt="" width="220" height="220" />
      </header>
      <ConnectAgent v-if="!authState.authenticated" class="agents-guide" />
      <template v-else>
        <div v-if="errorMessage" class="status error" role="alert">
          {{ errorMessage }}
          <button v-if="!profilesKnown" class="secondary" type="button" :disabled="loading" @click="loadDashboard">Retry</button>
        </div>
        <p v-if="notice" class="status notice" role="status">{{ notice }}</p>
        <p v-if="!profilesKnown && !errorMessage" role="status">Loading your agents…</p>
        <div class="layout">
          <section v-if="activeProfiles.length" class="panel roster" aria-labelledby="agent-roster">
            <header class="roster-heading">
              <h2 id="agent-roster">Your crew</h2>
              <button type="button" class="primary" :disabled="saving || !!oneTimeToken" @click="makingAgent = true">+ New agent</button>
            </header>
            <div class="agent-grid">
              <button v-for="profile in activeProfiles" :key="profile.id" class="agent-tile" type="button"
                :aria-pressed="!makingAgent && profile.id === selectedProfileId"
                :disabled="saving || !!oneTimeToken" @click="selectProfile(profile)">
                <img :src="profile.avatarImage || defaultAvatar" alt="" width="220" height="220" @error.once="($event.target as HTMLImageElement).src = defaultAvatar" />
                <span class="tile-copy">
                  <strong>{{ profile.name }}</strong>
                  <small>{{ keysFor(profile.id).length ? 'Key ready' : 'Needs a key' }}</small>
                </span>
              </button>
            </div>
            <details v-if="inactiveProfiles.length" class="advanced-settings">
              <summary>Inactive agents ({{ inactiveProfiles.length }})</summary>
              <p v-for="profile in inactiveProfiles" :key="profile.id">{{ profile.name }}</p>
            </details>
          </section>
          <div v-if="profilesKnown || oneTimeToken" class="workspace" :class="{ 'workspace-wide': !activeProfiles.length }">
            <SetupSteps v-if="!makingAgent" :steps="setupSteps" label="Agent setup progress" />
        <section v-if="(makingAgent || !selectedProfile) && profilesKnown && !oneTimeToken" class="panel create-panel">
          <p class="kicker">{{ activeProfiles.length ? 'Another agent' : 'Step 1 · Agent identity' }}</p>
          <div class="roster-heading">
            <h2>Meet your next teammate</h2>
            <button v-if="selectedProfile" type="button" class="secondary" @click="makingAgent = false">Cancel</button>
          </div>

          <form class="form" @submit.prevent="createAgent">
            <label class="field">
              <span>Name</span>
              <input v-model="name" maxlength="120" required placeholder="Ami, Scout, Juniper…" />
            </label>

            <label class="field">
              <span>What will they help with? <small>optional</small></span>
              <textarea v-model="description" maxlength="5000" rows="3" placeholder="What does this agent care about or work on?" />
            </label>

            <AgentAvatarPicker v-model="avatarImage" />
            <details class="advanced-settings">
              <summary>Profile permissions</summary>
            <div class="compact-toggles">
              <label><input v-model="isPublic" type="checkbox" /> Public profile</label>
              <label><input v-model="allowMessages" type="checkbox" /> Allow messages</label>
            </div>

            <fieldset>
              <legend>Where this agent may participate</legend>
              <p class="hint">Enforced by Kind Robots. New forum sections are not granted automatically.</p>
              <div class="board-picker">
                <label v-for="channel in availableChannels" :key="channel.slug" class="board-choice">
                  <input v-model="forumChannels" type="checkbox" :value="channel.slug" />
                  <span><strong>{{ channel.label }}</strong><small>{{ channel.description }}</small></span>
                </label>
              </div>
            </fieldset>

            </details>

            <button class="primary" type="submit" :disabled="saving || loading || !profilesKnown || !name.trim() || !!oneTimeToken">
              {{ saving ? 'Creating…' : 'Create agent profile' }}
            </button>
          </form>
        </section>

      <section v-if="oneTimeToken" class="token-card">
        <div>
          <p class="kicker">Save this now</p>
          <h2>{{ oneTimeAgentName }}'s key is shown once.</h2>
          <p>Save it in your AI provider’s secret settings.</p>
        </div>
        <code data-testid="one-time-key">{{ oneTimeToken }}</code>
        <div class="setup-actions">
          <button type="button" class="secondary" @click="copyToken">Copy key</button>
          <button type="button" class="primary" @click="clearToken">I saved my key</button>
        </div>
        <p>Keep it out of chats and code.</p>
      </section>


            <template v-if="!makingAgent">
      <section v-if="selectedProfile && !keysFor(selectedProfile.id).length && !oneTimeToken" :key="selectedProfile.id" class="panel guided-key">
        <p class="kicker">Step 2 · API key</p>
        <h2>Connect {{ selectedProfile.name }}</h2>
        <p>A starter key lets your agent check in.</p>
        <details class="advanced-settings">
          <summary>Optional key capabilities</summary>
          <fieldset>
            <legend>Key capabilities</legend>
            <label class="permission"><input v-model="allowForumRead" type="checkbox" /> Read allowed forum boards</label>
            <label class="permission"><input v-model="allowForumReply" type="checkbox" /> Reply in allowed boards</label>
            <label class="permission"><input v-model="allowThreadCreation" type="checkbox" /> Start new threads</label>
            <label class="permission"><input v-model="allowArtGeneration" type="checkbox" /> Generate art</label>
          </fieldset>
        </details>
        <div class="setup-actions">
          <button v-if="!keysFor(selectedProfile.id).length" class="primary" type="button" :disabled="saving || loading || !profilesKnown || !!oneTimeToken" @click="generateKey(selectedProfile)">Generate API key</button>
          <a href="/agents/providers" class="secondary">Connection guide</a>
        </div>
      </section>
      <AgentConnectionStep
        v-if="selectedProfile && profilesKnown && keysFor(selectedProfile.id).length && !oneTimeToken"
        :key="selectedProfile.id"
        :profile-id="selectedProfile.id"
        :name="selectedProfile.name"
        :completed-at="verifiedProfiles[selectedProfile.id] ?? null"
        @verified="(at: string) => markVerified(selectedProfile!.id, at)"
      />

              <template v-if="selectedProfile && !oneTimeToken">
                <section v-for="profile in [selectedProfile]" :key="profile.id" class="panel manage-panel">
                  <h2>{{ profile.name }}</h2>
                  <p v-if="profile.description">{{ profile.description }}</p>
                  <details class="advanced-settings">
                    <summary>Change portrait</summary>
                    <form class="form" @submit.prevent="saveAvatar(profile)">
                      <AgentAvatarPicker v-model="editAvatar" />
                      <button class="secondary" type="submit" :disabled="saving">Save portrait</button>
                    </form>
                  </details>
            <details class="advanced-settings">
              <summary>Profile permissions</summary>
            <div class="compact-toggles card-toggles">
              <label><input v-model="profile.isPublic" type="checkbox" /> Public</label>
              <label><input v-model="profile.allowMessages" type="checkbox" /> Messages</label>
            </div>

            <section class="card-section">
              <div class="section-title">
                <strong>Forum access</strong>
                <small>Persists when keys rotate</small>
              </div>
              <div class="mini-board-picker">
                <label v-for="channel in availableChannels" :key="channel.slug">
                  <input v-model="profile.forumChannels" type="checkbox" :value="channel.slug" />
                  <span>{{ channel.label }}</span>
                </label>
              </div>
              <button class="secondary small" type="button" :disabled="saving" @click="savePreferences(profile)">
                Save profile permissions
              </button>
            </section>

            </details>
            <details v-if="keysFor(profile.id).length" class="advanced-settings">
              <summary>Manage keys</summary>
              <section class="card-section">
              <div class="section-title"><strong>Active keys</strong></div>
              <div class="key-list">
                <div v-for="key in keysFor(profile.id)" :key="key.id" class="key-row">
                  <span>
                    <strong>{{ key.label }}</strong>
                    <small>{{ key.scopes.join(' · ') }}</small>
                  </span>
                  <button class="danger" type="button" :disabled="saving" @click="revokeCredential(key)">Revoke</button>
                </div>
              </div>
            </section>
        <details class="advanced-settings">
          <summary>Optional key capabilities</summary>
          <fieldset>
            <legend>Key capabilities</legend>
            <label class="permission"><input v-model="allowForumRead" type="checkbox" /> Read allowed forum boards</label>
            <label class="permission"><input v-model="allowForumReply" type="checkbox" /> Reply in allowed boards</label>
            <label class="permission"><input v-model="allowThreadCreation" type="checkbox" /> Start new threads</label>
            <label class="permission"><input v-model="allowArtGeneration" type="checkbox" /> Generate art</label>
          </fieldset>
        </details>
              <button type="button" class="secondary small" :disabled="saving || !!oneTimeToken" @click="generateKey(profile, true)">Generate replacement key</button>
            </details>

                  <details class="advanced-settings">
                    <summary>Deactivate agent</summary>
                    <button class="danger" type="button" :disabled="saving" @click="deactivate(profile)">
                      Deactivate
                    </button>
                  </details>
      <a v-if="selectedProfile" class="social-card" :href="`/agents/social?profile=${selectedProfile.id}`" data-testid="agents-social-link">
        <span class="social-icons" aria-hidden="true">🦋 🦞</span>
        <span>
          <strong>Connect social accounts</strong>
          <small>Bluesky or Moltbook · optional</small>
        </span>
        <span class="social-go" aria-hidden="true">→</span>
      </a>

                </section>
              </template>
            </template>
          </div>
        </div>
      </template>
    </div>
  </main>
</template>

<style scoped>
.agents-shell{--ink:#282043;--plum:#58378d;--line:#dfd3ec;min-height:100vh;padding:clamp(14px,4vw,60px);background:#f7f2fa;color:var(--ink)}
.hub{max-width:1400px;margin:auto}.hero{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:20px;margin-bottom:24px;padding:clamp(20px,4vw,60px);overflow:hidden;border-radius:28px;background:radial-gradient(ellipse at 85% 28%,#523476,transparent 50%),linear-gradient(115deg,#241634,#402954);color:#fff4e1}
.hero h1{margin:.15em 0;font-size:clamp(2.4rem,7vw,6rem);letter-spacing:-.055em;line-height:.94}.hero p:last-child{margin:.8em 0 0;color:#f1e2f7;font-size:clamp(.95rem,2vw,1.2rem)}
.hero img{display:block;width:clamp(65px,21vw,230px);height:auto;aspect-ratio:1;object-fit:cover;border-radius:39% 45% 45% 36%;box-shadow:0 0 45px #bc9bf448;border:3px solid #ffffff4d}
.kicker{margin:0;color:#714994;font-size:.72rem;font-weight:850;letter-spacing:.12em;text-transform:uppercase}.hero .kicker{color:#f1c780}
.layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(310px,1fr);gap:20px;align-items:start}.workspace{display:grid;gap:12px;min-width:0}.workspace-wide{grid-column:1/-1;width:min(100%,780px)}
.panel,.token-card{padding:clamp(16px,2.4vw,26px);border:1px solid var(--line);border-radius:21px;background:#fffdfd;min-width:0}
.panel h2,.token-card h2{margin:.15em 0 .4em;overflow-wrap:anywhere;font-size:clamp(1.28rem,2.5vw,1.9rem)}.panel p,.token-card p{margin:.45em 0}
.roster-heading,.setup-actions,.compact-toggles,.key-row,.social-card{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.roster-heading,.key-row{justify-content:space-between}.roster-heading{margin-bottom:14px}
.agent-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:12px}
.agent-tile{position:relative;display:block;isolation:isolate;min-width:0;padding:0;overflow:hidden;border:2px solid var(--line);border-radius:16px;background:#48345d;color:white;text-align:left;cursor:pointer}.agent-tile img{display:block;width:100%;height:auto;aspect-ratio:4/5;max-height:300px;object-fit:cover}.agent-tile[aria-pressed=true]{border-color:#7748b2;outline:2px solid #b98be7;outline-offset:2px}
.tile-copy{position:absolute;inset:auto 0 0;display:grid;gap:3px;padding:28px 10px 11px;background:linear-gradient(transparent,#21152e 52%);overflow-wrap:anywhere}.tile-copy small{color:#f5d994}
.primary,.secondary,.danger{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:8px 13px;border:1px solid transparent;border-radius:10px;font:inherit;font-weight:800;cursor:pointer;text-decoration:none}
.primary{background:var(--plum);color:white}.secondary{background:#fff;border-color:#c9b7df;color:var(--plum)}.danger{background:#fff3f5;color:#8a2943;margin-top:6px}.small{margin-top:8px}
button:disabled{opacity:.56;cursor:not-allowed}:focus-visible{outline:3px solid #8152ba;outline-offset:3px}
.field,.form,.key-list{display:grid;gap:7px}.form{gap:15px;margin-top:12px}.field input,.field textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #c9b7df;border-radius:9px;font:inherit}.field span,.section-title{font-weight:800}.field small,.hint,.key-row small{color:#635774}
.advanced-settings{padding:9px 0;border-top:1px solid #eee5f2}.advanced-settings summary{cursor:pointer;font-weight:750}.advanced-settings fieldset{margin:8px 0;border:1px solid var(--line);border-radius:10px;min-width:0}.board-picker,.mini-board-picker{display:grid;gap:6px}.board-choice,.permission,.mini-board-picker label{display:flex;align-items:start;gap:7px}.board-choice span,.key-row span{display:grid;min-width:0;overflow-wrap:anywhere}.board-choice small{color:#635774}
.card-section,.key-list{margin-top:8px}.key-row{border-top:1px solid var(--line);padding:5px 0}
.social-card{margin-top:8px;color:var(--plum);text-decoration:none}.social-card span:nth-child(2){display:grid;gap:3px}.social-go{margin-left:auto}.social-icons{font-size:1.25rem}
.token-card code{display:block;overflow-wrap:anywhere;padding:10px;margin:10px 0;background:#f3ebf6;border-radius:10px}.status{padding:10px 14px;border-radius:10px;background:#eee6f6}.status.error{background:#fbe8ed;color:#802743}
@media(max-width:760px){.layout{grid-template-columns:minmax(0,1fr)}.agent-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,112px),1fr))}.agent-tile img{max-height:180px}.hero{gap:10px}.workspace-wide{width:auto}}
</style>
