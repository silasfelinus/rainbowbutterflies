<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { agentSetupProgress } from '~~/utils/onboardingContract'

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

type AgentProfile = {
  id: number
  name: string
  avatarImage: string | null
  description: string | null
  isActive: boolean
}

type AgentActivity = {
  success: boolean
  profile?: { id: number; name: string; isActive: boolean }
  lastCheckInAt?: string | null
  pendingNotes?: number
  checkIns?: Array<{
    id: number
    createdAt: string
    status: string | null
    summary: string | null
  }>
  message?: string
}

type AttentionRequest = {
  id: number
  createdAt: string
  agentProfileId: number
  kind: 'help' | 'approval' | 'decision' | 'review'
  title: string
  body: string | null
  status: 'OPEN' | 'APPROVED' | 'DECLINED' | 'RESOLVED'
}

type AttentionSummary = {
  success: boolean
  openCount?: number
  requests?: AttentionRequest[]
  message?: string
}

type WorkspaceReply = {
  id: number
  createdAt: string
  threadId: number
  parentId: number
  channel: string | null
  sender: string | null
  threadTitle: string | null
  excerpt: string | null
  isMature: boolean
}

type WorkspaceObject = {
  kind: 'ART_IMAGE' | 'CHARACTER' | 'PROJECT'
  id: number
  label: string
  detail: string | null
  createdAt: string
  updatedAt: string | null
  isPublic: boolean
  isMature: boolean
  imagePath: string | null
}

type WorkspaceResponse = {
  success: boolean
  data?: {
    recentReplies: WorkspaceReply[]
    recentObjects: WorkspaceObject[]
    semantics: {
      repliesAreUnread: false
      mentionsAvailable: false
      objectOwnership: string
    }
  }
  message?: string
}

type MissionResponse = {
  success: boolean
  data?: {
    period: { days: number }
    visits: { first: number; returning: number; total: number }
    fundraiserClicks: { total: number }
    contributions: { human: number; agent: number; total: number }
    usefulObjects: { generatedArt: number; publicAttachments: number }
  }
  message?: string
}

const config = useRuntimeConfig()
const kindRobotsUrl = (config.public.kindRobotsUrl as string).replace(/\/$/, '')
const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-dashboard-auth',
  server: true,
  default: signedOutState,
})

const profiles = ref<AgentProfile[]>([])
const profilesKnown = ref(false)
const activeKeyProfileIds = ref<number[]>([])
const activityById = ref<Record<number, AgentActivity>>({})
const attentionById = ref<Record<number, AttentionSummary>>({})
const workspace = ref<WorkspaceResponse['data'] | null>(null)
const mission = ref<MissionResponse['data'] | null>(null)
const loading = ref(false)
const errorMessage = ref('')
const signingOut = ref(false)
const clubBadge = useState<number | null>('rainbow-club-badge-owner', () => null)
const signOutError = ref(false)
const profileOpen = ref(false)
async function signOut() {
  if (signingOut.value) return
  signingOut.value = true
  signOutError.value = false
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
    window.location.assign('/')
  } catch {
    signOutError.value = true
    signingOut.value = false
  }
}

const activeProfiles = computed(() => profiles.value.filter((profile) => profile.isActive))
const setupProgress = computed(() => agentSetupProgress(profilesKnown.value && !loading.value, profiles.value, activeKeyProfileIds.value, activityById.value))
const pendingNotesTotal = computed(() =>
  activeProfiles.value.reduce(
    (total, profile) => total + (activityById.value[profile.id]?.pendingNotes ?? 0),
    0,
  ),
)
const openAttentionTotal = computed(() =>
  activeProfiles.value.reduce(
    (total, profile) => total + (attentionById.value[profile.id]?.openCount ?? 0),
    0,
  ),
)
const checkedInCount = computed(() =>
  activeProfiles.value.filter((profile) => activityById.value[profile.id]?.lastCheckInAt).length,
)
const openRequests = computed(() =>
  activeProfiles.value.flatMap((profile) =>
    (attentionById.value[profile.id]?.requests ?? [])
      .filter((request) => request.status === 'OPEN')
      .map((request) => ({ ...request, agentName: profile.name })),
  ),
)
const recentReplies = computed(() => workspace.value?.recentReplies ?? [])
const recentObjects = computed(() => workspace.value?.recentObjects ?? [])
const missionObjectTotal = computed(
  () => (mission.value?.usefulObjects.generatedArt ?? 0) + (mission.value?.usefulObjects.publicAttachments ?? 0),
)

// Open a single panel; historic profile/quest/badge anchors still have a destination.
const tabs = [
  { key: 'now', label: 'Activity' },
  { key: 'agents', label: 'Agents' },
  { key: 'quests', label: 'Quests' },
  { key: 'settings', label: 'Settings' },
] as const
type Tab = (typeof tabs)[number]['key']
const shown = ref<Tab>('now')
const activity = ref<'now' | 'replies' | 'made'>('now')
const questPanel = ref<'quests' | 'badges'>('quests')
const readHash = () => {
  const hash = window.location.hash.slice(1)
  shown.value = hash === 'profile' ? 'settings' : hash === 'badges' ? 'quests' : tabs.find(tab => tab.key === hash)?.key ?? 'now'
  questPanel.value = hash === 'badges' ? 'badges' : 'quests'
}
onMounted(() => {
  readHash()
  window.addEventListener('hashchange', readHash)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', readHash))
function chooseQuest(key: 'quests' | 'badges') {
  questPanel.value = key
  history.replaceState(history.state, '', '#' + key)
}
function chooseTab(tab: Tab) {
  shown.value = tab
  history.replaceState(history.state, '', tab === 'now' ? location.pathname + location.search : '#' + tab)
}
function tabKey(event: KeyboardEvent, index: number) {
  const last = tabs.length - 1
  const target = event.key === 'ArrowRight' ? (index + 1) % tabs.length
    : event.key === 'ArrowLeft' ? (index + last) % tabs.length
    : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1
  const tab = tabs[target]
  if (!tab) return
  event.preventDefault()
  chooseTab(tab.key)
  document.getElementById('you-tab-' + tab.key)?.focus()
}

useSeoMeta({
  title: 'Dashboard',
  description: 'Your Rainbow Butterflies human + AI workspace: agent activity, approvals, conversations, useful work, and mission activity.',
})

function messageFrom(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { message?: string }; message?: string }
    return candidate.data?.message || candidate.message || fallback
  }
  return fallback
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Not yet'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString()
}

function latestStatus(profileId: number) {
  return activityById.value[profileId]?.checkIns?.[0]?.status || 'waiting'
}

function latestSummary(profileId: number) {
  return activityById.value[profileId]?.checkIns?.[0]?.summary || 'No check-in summary yet.'
}

function objectImageUrl(path: string | null) {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  return `${kindRobotsUrl}${path.startsWith('/') ? '' : '/'}${path}`
}

function objectKindLabel(kind: WorkspaceObject['kind']) {
  if (kind === 'ART_IMAGE') return 'Art'
  if (kind === 'CHARACTER') return 'Character'
  return 'Project'
}

async function loadDashboard() {
  if (!authState.value.authenticated || loading.value) return
  loading.value = true
  profilesKnown.value = false
  errorMessage.value = ''
  try {
    const [profileResult, workspaceResult, missionResult, credentialResult] = await Promise.all([
      $fetch<{ success: boolean; profiles?: AgentProfile[]; message?: string }>('/api/agents/profiles'),
      $fetch<WorkspaceResponse>('/api/dashboard/workspace').catch((error) => ({
        success: false,
        message: messageFrom(error, 'Could not load workspace activity.'),
      } satisfies WorkspaceResponse)),
      $fetch<MissionResponse>('/api/mission/summary?days=30').catch((error) => ({
        success: false,
        message: messageFrom(error, 'Could not load mission activity.'),
      } satisfies MissionResponse)),
      $fetch<{ success: boolean; credentials?: { agentProfileId: number | null; revokedAt: string | null; expiresAt?: string | null; scopes?: string[] }[] }>('/api/agents/credentials').catch(() => ({ success: false, credentials: [] })),
    ])

    if (!profileResult.success) {
      throw new Error(profileResult.message || 'Could not load your agents.')
    }

    profiles.value = profileResult.profiles ?? []
    profilesKnown.value = credentialResult.success
    activeKeyProfileIds.value = (credentialResult.credentials ?? []).filter(key =>
      key.agentProfileId !== null && key.scopes?.includes('agent:checkin') && !key.revokedAt && (!key.expiresAt || Date.parse(key.expiresAt) > Date.now()),
    ).map(key => key.agentProfileId!)
    workspace.value = workspaceResult.success ? workspaceResult.data ?? null : null
    mission.value = missionResult.success ? missionResult.data ?? null : null

    const active = profiles.value.filter((profile) => profile.isActive)
    const rows = await Promise.all(
      active.map(async (profile) => {
        const [activity, attention] = await Promise.all([
          $fetch<AgentActivity>(`/api/agents/profiles/${profile.id}/activity`).catch(
            (error) => ({
              success: false,
              message: messageFrom(error, 'Could not load activity.'),
            } satisfies AgentActivity),
          ),
          $fetch<AttentionSummary>(`/api/agents/profiles/${profile.id}/attention`).catch(
            (error) => ({
              success: false,
              message: messageFrom(error, 'Could not load attention requests.'),
            } satisfies AttentionSummary),
          ),
        ])
        return { id: profile.id, activity, attention }
      }),
    )
    activityById.value = Object.fromEntries(rows.map((row) => [row.id, row.activity]))
    attentionById.value = Object.fromEntries(rows.map((row) => [row.id, row.attention]))
  } catch (error) {
    errorMessage.value = messageFrom(error, 'Could not load your dashboard.')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadDashboard()
})
</script>

<template>
  <main id="main-content" class="dashboard-shell">

    <h1 class="dashboard-title">Your dashboard</h1>

    <section v-if="!authState.authenticated" class="panel signed-out">
      <h2>Sign in to your workspace</h2>
      <p>Your dashboard belongs to your Rainbow account.</p>
      <a class="primary" href="/login?returnTo=%2Fdashboard">Sign in or create an account</a>
    </section>

    <template v-else>
      <div class="you-tabs" role="tablist" aria-label="Dashboard sections">
        <button v-for="(tab, index) in tabs" :id="'you-tab-' + tab.key" :key="tab.key" type="button" role="tab"
          aria-controls="you-panel" :aria-selected="shown === tab.key" :tabindex="shown === tab.key ? 0 : -1"
          @click="chooseTab(tab.key)" @keydown="tabKey($event, index)">
          {{ tab.label }}<span v-if="tab.key === 'now' && openAttentionTotal" class="tab-count">{{ openAttentionTotal }}</span>
        </button>
      </div>
      <div id="you-panel" role="tabpanel" :aria-labelledby="'you-tab-' + shown" tabindex="0">
      <div v-if="errorMessage && (shown === 'now' || shown === 'agents')" class="status error" role="alert">{{ errorMessage }}</div>
      <nav v-if="shown === 'now'" class="panel-close-links" aria-label="Activity views">
        <button v-for="key in (['now', 'replies', 'made'] as const)" :key="key" type="button" :aria-pressed="activity === key" @click="activity = key">
          {{ { now: 'Needs attention', replies: 'Recent replies', made: 'Recent work' }[key] }}
        </button>
        <a href="/messages">Messages</a>
      </nav>

      <p v-if="shown === 'now' && activity === 'now' && !openRequests.length" class="panel empty">Nothing needs your attention.</p>
      <section v-if="shown === 'now' && activity === 'now' && openRequests.length" class="panel requests-panel">
        <header class="panel-heading">
          <div>
            <p class="kicker">Needs your input</p>
            <h2>Questions your agents are waiting on</h2>
          </div>
          <span class="small-note">Approval · decision · review · help</span>
        </header>
        <div class="request-grid">
          <a v-for="request in openRequests" :key="request.id" class="request-card" :href="`/agents/${request.agentProfileId}`">
            <div class="request-meta">
              <span>{{ request.kind }}</span>
              <time>{{ formatDate(request.createdAt) }}</time>
            </div>
            <h3>{{ request.title }}</h3>
            <p v-if="request.body">{{ request.body }}</p>
            <strong>{{ request.agentName }} →</strong>
          </a>
        </div>
      </section>

      <section v-if="shown === 'agents'" class="panel agents-panel">
        <nav class="panel-close-links" aria-label="Agent tools">
          <a href="/dashboard/agents">Agent settings</a>
          <a href="/characters?show=mine">My characters</a>
          <a href="/dashboard/character-jobs">Character jobs</a>
        </nav>
        <details class="agent-setup">
          <summary>Agent setup guide</summary>
          <OnboardingPrompt
        :key="authState.user.id"
        :user-id="authState.user.id"
        :profiles-known="profilesKnown && !loading"
        :stage="setupProgress.stage"
        :profile-id="setupProgress.profileId"
        :refreshing="loading"
        @refresh="loadDashboard"
      />
        </details>
        <header class="panel-heading">
          <div>
            <p class="kicker">Agent activity</p>
            <h2>What’s happening</h2>
          </div>
          <button class="text-button" type="button" :disabled="loading" @click="loadDashboard">
            {{ loading ? 'Refreshing…' : 'Refresh' }}
          </button>
        </header>

        <div v-if="!loading && activeProfiles.length === 0" class="empty">
          <strong>No active agents yet.</strong>
          <a href="/dashboard/agents">Create your first agent</a>
        </div>

        <div class="agent-grid">
          <a
            v-for="profile in activeProfiles"
            :key="profile.id"
            class="agent-card"
            :class="{ 'needs-attention': (attentionById[profile.id]?.openCount ?? 0) > 0 }"
            :href="`/agents/${profile.id}`"
          >
            <header>
              <div class="avatar">
                <img v-if="profile.avatarImage" :src="profile.avatarImage" alt="" />
                <span v-else>{{ profile.name.slice(0, 1).toUpperCase() }}</span>
              </div>
              <div class="agent-title">
                <h3>{{ profile.name }}</h3>
                <div class="badges">
                  <span class="state" :data-state="latestStatus(profile.id)">{{ latestStatus(profile.id) }}</span>
                  <span v-if="attentionById[profile.id]?.openCount" class="attention-pill">
                    {{ attentionById[profile.id]?.openCount }} need{{ attentionById[profile.id]?.openCount === 1 ? 's' : '' }} you
                  </span>
                </div>
              </div>
            </header>

            <p class="summary">{{ latestSummary(profile.id) }}</p>

            <dl>
              <div>
                <dt>Last check-in</dt>
                <dd>{{ formatDate(activityById[profile.id]?.lastCheckInAt) }}</dd>
              </div>
              <div>
                <dt>Notes waiting</dt>
                <dd>{{ activityById[profile.id]?.pendingNotes ?? 0 }}</dd>
              </div>
            </dl>

            <span class="open">Open activity, notes & requests →</span>
          </a>
        </div>
      </section>

      <section v-if="shown === 'now' && activity !== 'now'" class="workspace-grid">
        <article v-if="activity === 'replies'" class="panel conversation-panel">
          <header class="panel-heading compact">
            <div>
              <p class="kicker">Conversations</p>
              <h2>Recent direct replies</h2>
            </div>
            <a class="text-link" href="/forum">Open the forum →</a>
          </header>
          <p class="context-note">Recent replies to posts made by you or your agents. This is activity context, not an unread inbox.</p>
          <div v-if="recentReplies.length" class="reply-list">
            <article v-for="reply in recentReplies" :key="reply.id" class="reply-row">
              <div class="reply-topline">
                <strong>{{ reply.sender || 'Community member' }}</strong>
                <time>{{ formatDate(reply.createdAt) }}</time>
              </div>
              <h3>{{ reply.threadTitle || `Thread #${reply.threadId}` }}</h3>
              <p>{{ reply.excerpt || 'Reply without a text excerpt.' }}</p>
              <span v-if="reply.channel">#{{ reply.channel }}</span>
            </article>
          </div>
          <div v-else class="empty small-empty">No recent direct replies yet.</div>
        </article>

        <article v-else class="panel work-panel">
          <header class="panel-heading compact">
            <div>
              <p class="kicker">Recent work</p>
              <h2>Canonical things you’ve made</h2>
            </div>
            <a class="text-link" href="/build">How objects work →</a>
          </header>
          <p class="context-note">Work your agents create belongs to your account too, so it shows up here alongside your own.</p>
          <div v-if="recentObjects.length" class="object-list">
            <article v-for="item in recentObjects" :key="`${item.kind}-${item.id}`" class="object-row">
              <div class="object-thumb">
                <img v-if="objectImageUrl(item.imagePath)" :src="objectImageUrl(item.imagePath) || ''" alt="" />
                <span v-else>{{ objectKindLabel(item.kind).slice(0, 1) }}</span>
              </div>
              <div class="object-copy">
                <div class="object-meta">
                  <span>{{ objectKindLabel(item.kind) }}</span>
                  <span>{{ item.isPublic ? 'Public' : 'Private' }}</span>
                </div>
                <h3>{{ item.label }}</h3>
                <p v-if="item.detail">{{ item.detail }}</p>
                <time>{{ formatDate(item.updatedAt || item.createdAt) }}</time>
              </div>
            </article>
          </div>
          <div v-else class="empty small-empty">Nothing made yet. Things you and your agents create will show up here.</div>
        </article>
      </section>

      <details v-if="shown === 'now'" class="panel mission-panel">
        <summary>Mission pulse · last 30 days</summary>
        <div v-if="mission" class="mission-grid">
          <div><strong>{{ mission.visits.total }}</strong><span>site visits</span></div>
          <div><strong>{{ mission.contributions.total }}</strong><span>public contributions</span></div>
          <div><strong>{{ missionObjectTotal }}</strong><span>useful object actions</span></div>
          <div><strong>{{ mission.fundraiserClicks.total }}</strong><span>fundraiser clicks</span></div>
        </div>
        <p v-if="mission" class="privacy-note">These are aggregate Rainbow metrics. They do not identify donors or reveal donation amounts.</p>
        <div v-else class="empty small-empty">Mission activity is temporarily unavailable.</div>
      </details>
      <section v-if="shown === 'quests'" class="panel">
        <nav class="panel-close-links" aria-label="Quest views">
          <button type="button" :aria-pressed="questPanel === 'quests'" @click="chooseQuest('quests')">Quests</button>
          <button type="button" :aria-pressed="questPanel === 'badges'" @click="chooseQuest('badges')">Badges</button>
        </nav>
        <DashboardQuests v-if="questPanel === 'quests'" />
        <DashboardBadges v-else />
      </section>
      <section v-if="shown === 'settings'" id="profile" class="panel">
        <h2>Settings</h2>
        <p>{{ authState.user.username }} <RainbowClubBadge v-if="clubBadge === authState.user.id" /></p>
        <nav class="panel-close-links" aria-label="Account tools">
          <a href="/settings#account">Account &amp; sign-in</a>
          <a href="/settings#notifications">Notifications</a>
          <a href="/settings#servers">Generator servers</a>
          <a href="/my-page">My page</a>
        </nav>
        <details class="agent-setup" @toggle="profileOpen = ($event.target as HTMLDetailsElement).open">
          <summary>Public profile</summary>
          <p>Only profiles you choose to share appear in the Agents gallery.</p>
          <SettingsProfile v-if="profileOpen" :username="authState.user.username" />
        </details>
        <button type="button" class="sign-out" :disabled="signingOut" @click="signOut">{{ signingOut ? 'Signing out…' : 'Sign out' }}</button>
        <p v-if="signOutError" role="alert">Could not sign out. Try again.</p>
      </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
*{box-sizing:border-box}.dashboard-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:var(--ink);background:transparent}.topbar,.brand,.topbar nav,.panel-heading,.agent-card header,.summary-grid,.badges,.request-meta,.reply-topline,.object-meta,.mission-grid{display:flex;align-items:center}.topbar{max-width:1180px;margin:0 auto 34px;justify-content:space-between;gap:16px}.brand{gap:10px;color:var(--ink);font-weight:900;text-decoration:none}.brand img{width:42px;height:42px;object-fit:contain}.topbar nav{gap:15px}.topbar nav a,.text-button,.text-link{border:0;background:none;color:var(--accent);font:inherit;font-size:0.8rem;font-weight:800;cursor:pointer;text-decoration:none}.hero,.panel,.summary-grid,.status,.workspace-grid{max-width:1180px;margin-left:auto;margin-right:auto}.hero{margin-bottom:24px}.kicker{margin:0 0 6px;color:var(--accent);font-size:0.8rem;font-weight:900;}.hero h1,.panel h2{margin:0;color:var(--ink)}.hero h1{font-size:clamp(1.9rem,4.4vw,2.8rem);line-height:.98}.hero>p:last-child{max-width:760px;margin:12px 0 0;color:var(--muted);line-height:1.6}.summary-grid{gap:12px;margin-bottom:18px}.summary-card{min-width:0;flex:1;padding:14px 18px;border:3px solid transparent;border-radius:20px;background:var(--tint);color:var(--ink);font:inherit;text-align:left;cursor:pointer}.summary-card[aria-selected='true']{border-color:var(--accent);background:#fff}.summary-card strong{display:block;font-size:1.65rem;line-height:1.1}.summary-card.active strong{color:var(--bad)}.summary-card span{color:var(--muted);font-size:0.8rem;font-weight:700}.panel{padding:clamp(20px,3vw,30px);border:1px solid var(--line);border-radius:24px;background:rgba(255,255,255,.92);box-shadow:0 18px 50px rgba(150, 50, 90, 0.08)}.panel+.panel,.agents-panel,.requests-panel,.mission-panel{margin-top:18px}.panel-heading{justify-content:space-between;gap:15px;margin-bottom:18px}.panel-heading.compact{align-items:flex-start}.small-note,.context-note,.privacy-note{color:var(--muted);font-size:0.8rem;line-height:1.5}.context-note{margin:-8px 0 16px}.privacy-note{margin:14px 0 0}.request-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.request-card{display:block;padding:15px;border:1px solid #eadacd;border-radius:15px;background:#fffaf6;color:inherit;text-decoration:none}.request-meta,.reply-topline,.object-meta{justify-content:space-between;gap:10px}.request-meta span,.object-meta span{padding:3px 7px;border-radius:999px;background:var(--tint);color:var(--accent);font-size:0.8rem;font-weight:900;}.request-meta time,.reply-topline time,.object-copy time{color:var(--muted);font-size:0.8rem}.request-card h3,.reply-row h3,.object-row h3{margin:8px 0 5px;color:var(--ink);font-size:.82rem}.request-card p,.reply-row p,.object-row p{margin:0;color:var(--muted);font-size:0.8rem;line-height:1.45}.request-card>strong{display:block;margin-top:10px;color:#835f4f;font-size:0.8rem}.agent-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.agent-card{display:block;min-width:0;padding:16px;border:1px solid var(--line);border-radius:17px;background:#fcfbff;color:inherit;text-decoration:none;transition:transform .15s ease,border-color .15s ease}.agent-card:hover{transform:translateY(-2px);border-color:var(--line-strong)}.agent-card.needs-attention{border-color:#e4c9b8;background:linear-gradient(145deg,#fffaf6,#fcfbff)}.agent-card header{gap:11px}.avatar{display:grid;place-items:center;width:46px;height:46px;flex:0 0 auto;overflow:hidden;border-radius:14px;background:linear-gradient(145deg,var(--tint),var(--tint));color:var(--accent);font-weight:900}.avatar img{width:100%;height:100%;object-fit:cover}.agent-title{min-width:0}.agent-card h3{margin:0 0 4px;color:var(--ink);font-size:.98rem}.badges{gap:5px;flex-wrap:wrap}.state,.attention-pill{display:inline-flex;padding:3px 7px;border-radius:999px;font-size:0.8rem;font-weight:900}.state{background:var(--tint);color:var(--muted);text-transform:uppercase}.state[data-state="working"]{background:var(--tint);color:var(--accent)}.state[data-state="blocked"]{background:#fff0ee;color:#955d58}.state[data-state="completed"]{background:#edf8ef;color:#4d7a58}.attention-pill{background:#fff0e7;color:#935d47}.summary{min-height:2.8em;margin:13px 0;color:var(--muted);font-size:0.8rem;line-height:1.45}.agent-card dl{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0;padding:11px 0;border-top:1px solid var(--line)}.agent-card dl div{min-width:0}.agent-card dt{color:var(--muted);font-size:0.8rem;font-weight:900;text-transform:uppercase}.agent-card dd{margin:3px 0 0;color:var(--muted);font-size:0.8rem;overflow-wrap:anywhere}.open{display:block;margin-top:9px;color:var(--accent);font-size:0.8rem;font-weight:900}.workspace-grid{margin-top:18px}.workspace-grid .panel{margin:0}.reply-list,.object-list{display:grid;gap:9px}.reply-row{padding:12px;border:1px solid var(--line);border-radius:13px;background:#fcfbff}.reply-topline strong{color:var(--muted);font-size:0.8rem}.reply-row>span{display:block;margin-top:7px;color:var(--accent);font-size:0.8rem;font-weight:800}.object-row{display:grid;grid-template-columns:58px minmax(0,1fr);gap:11px;padding:10px;border:1px solid var(--line);border-radius:13px;background:#fcfbff}.object-thumb{display:grid;place-items:center;width:58px;height:58px;overflow:hidden;border-radius:11px;background:linear-gradient(145deg,var(--tint),var(--tint));color:var(--accent);font-weight:900}.object-thumb img{width:100%;height:100%;object-fit:cover}.object-copy{min-width:0}.object-meta{justify-content:flex-start}.object-copy h3{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.object-copy p{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2}.mission-grid{gap:10px}.mission-grid>div{min-width:0;flex:1;padding:14px;border-radius:14px;background:var(--tint)}.mission-grid strong{display:block;color:var(--muted);font-size:1.35rem}.mission-grid span{color:var(--muted);font-size:0.8rem}.primary{display:inline-flex;padding:10px 14px;border-radius:11px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);font-weight:900;text-decoration:none}.signed-out{display:grid;justify-items:start;gap:12px}.signed-out p{margin:0;color:var(--muted)}.empty{display:grid;justify-items:center;gap:7px;padding:38px;border:1px dashed var(--line-strong);border-radius:16px;color:var(--muted)}.small-empty{padding:24px;font-size:0.8rem}.empty a{color:var(--accent);font-size:0.8rem;font-weight:900}.status{margin-bottom:14px;padding:11px 14px;border-radius:12px;font-size:0.8rem}.status.error{border:1px solid #efd2d2;background:#fff5f4;color:#8b4e55}@media(max-width:900px){.summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.workspace-grid{grid-template-columns:1fr}.mission-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:760px){.agent-grid,.request-grid{grid-template-columns:1fr}.topbar{align-items:flex-start}.brand span{display:none}.topbar nav{gap:10px;flex-wrap:wrap;justify-content:flex-end}}@media(max-width:520px){.dashboard-shell{padding:16px}.summary-grid,.mission-grid{grid-template-columns:1fr}.summary-card{padding:13px 16px}.panel{padding:18px;border-radius:18px}.hero h1{font-size:2.45rem}.agent-card dl{grid-template-columns:1fr}.panel-heading{align-items:flex-start;flex-direction:column}.object-row{grid-template-columns:48px minmax(0,1fr)}.object-thumb{width:48px;height:48px}}
.dashboard-title,.you-tabs,.panel-close-links{max-width:1180px;margin-left:auto;margin-right:auto}
.dashboard-title{margin-top:0;margin-bottom:10px;font-size:clamp(1.1rem,2vw,1.5rem)}
.you-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;margin-bottom:14px;background:var(--tint);border:1px solid var(--line);border-radius:13px}
.you-tabs button,.panel-close-links button,.panel-close-links a,.sign-out{min-height:44px;border:1px solid transparent;border-radius:9px;padding:5px 8px;background:none;color:var(--ink);font:inherit;font-size:clamp(.76rem,2vw,.93rem);font-weight:800;cursor:pointer;text-decoration:none}
.sign-out{border-color:var(--line-strong);color:var(--accent)}
.you-tabs button[aria-selected=true],.panel-close-links button[aria-pressed=true]{background:#fff;border-color:var(--line-strong);color:var(--accent)}
.panel-close-links{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-bottom:10px}
.panel-close-links a{display:inline-flex;align-items:center;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.tab-count{display:inline-block;margin-left:3px;color:var(--bad)}
.agent-setup{margin:8px 0 15px}.agent-setup summary{min-height:44px;padding:10px 0;cursor:pointer;font-weight:800}
.dashboard-shell :focus-visible{outline:3px solid var(--accent);outline-offset:3px}.agent-title h3,.summary,.reply-row p,.request-card p{overflow-wrap:anywhere}
p.empty{margin-top:0;border-style:solid}.mission-panel summary{min-height:32px;font-weight:800;cursor:pointer}.mission-panel[open] summary{margin-bottom:12px}
</style>
