<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  PAGE_NOTE_IDEAS,
  checkRainbowPageNote,
  type PublicPageStyle,
} from '~~/utils/pageStyleContract'

// "My page": family members and admins leave a note and a Conductor agent
// designs their personal page from scratch: its own stylesheet, art and
// sections. The site never interprets the note or calls a model. Kind Robots
// re-checks everything the agent sends, and the design is drawn inside this
// one page only (see themed-page.vue).

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

type PageRequest = {
  id: number
  note: string
  status: 'PENDING' | 'CLAIMED' | 'APPLIED' | 'REJECTED' | 'CANCELLED' | string
  createdAt: string
  processedAt: string | null
  summary: string | null
  rejectReason: string | null
}

type HistoryRow = {
  id: number
  createdAt: string
  source: string
  isActive: boolean
  mood: string | null
  accent: string | null
  background: string | null
}

type MinePayload = {
  success?: boolean
  userId: number
  eligible: boolean
  style: PublicPageStyle | null
  history: HistoryRow[]
  requests: PageRequest[]
  allowance: { canRequest: boolean; reason: string | null; remainingToday: number }
  limits: { noteMaxLength: number; requestsPerUserPerDay: number }
}

const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: auth } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-auth-me',
  default: signedOutState,
})
const authState = computed(() => auth.value ?? signedOutState())
const username = computed(() => (authState.value.authenticated ? authState.value.user.username : ''))

const mine = ref<MinePayload | null>(null)
const loading = ref(false)
const loadError = ref('')
const note = ref('')
const sending = ref(false)
const message = ref('')
const messageTone = ref<'good' | 'bad'>('good')
const busyId = ref<string | null>(null)

const maxLength = computed(() => mine.value?.limits.noteMaxLength ?? 2000)
const openRequest = computed(() =>
  (mine.value?.requests ?? []).find((item) => item.status === 'PENDING' || item.status === 'CLAIMED') ?? null,
)
const pastRequests = computed(() =>
  (mine.value?.requests ?? []).filter((item) => item !== openRequest.value).slice(0, 6),
)
const earlierLooks = computed(() => (mine.value?.history ?? []).filter((row) => !row.isActive))
const noteCheck = computed(() => (note.value.trim() ? checkRainbowPageNote(note.value) : null))
const eligible = computed(() => Boolean(mine.value?.eligible))
const canSend = computed(
  () =>
    eligible.value &&
    Boolean(mine.value?.allowance.canRequest) &&
    !sending.value &&
    note.value.trim().length >= 3 &&
    !noteCheck.value?.rejected,
)

useSeoMeta({
  title: 'My page · Rainbow Butterflies',
  description: 'Leave a note and a studio agent designs your personal page.',
})

async function load() {
  if (!authState.value.authenticated) return
  loading.value = true
  loadError.value = ''
  try {
    mine.value = await $fetch<MinePayload>('/api/homepage/mine')
  } catch {
    loadError.value = 'Your page settings didn’t load. Try again in a moment.'
  } finally {
    loading.value = false
  }
}

function errorText(error: unknown, fallback: string) {
  const data = (error as { data?: { message?: unknown } })?.data
  return typeof data?.message === 'string' && data.message ? data.message : fallback
}

function say(text: string, tone: 'good' | 'bad' = 'good') {
  message.value = text
  messageTone.value = tone
}

async function sendNote() {
  if (!canSend.value) return
  sending.value = true
  try {
    await $fetch('/api/homepage/requests', { method: 'POST', body: { note: note.value } })
    note.value = ''
    say('Sent. A studio agent will design your page, usually within a day.')
    await load()
  } catch (error) {
    say(errorText(error, 'That note didn’t send. Try again in a moment.'), 'bad')
  } finally {
    sending.value = false
  }
}

async function cancelNote(id: number) {
  busyId.value = `cancel-${id}`
  try {
    await $fetch(`/api/homepage/requests/${id}`, { method: 'DELETE' })
    say('Note withdrawn.')
    await load()
  } catch (error) {
    say(errorText(error, 'That note couldn’t be withdrawn.'), 'bad')
  } finally {
    busyId.value = null
  }
}

async function restore(to: 'default' | 'previous' | number) {
  busyId.value = `restore-${to}`
  try {
    await $fetch('/api/homepage/revert', { method: 'POST', body: { to } })
    say(to === 'default' ? 'Back to the classic Rainbow look.' : 'That look is back on your page.')
    await load()
  } catch (error) {
    say(errorText(error, 'That look couldn’t be restored.'), 'bad')
  } finally {
    busyId.value = null
  }
}

function statusLabel(status: string) {
  if (status === 'PENDING') return 'Waiting for the studio'
  if (status === 'CLAIMED') return 'Being styled now'
  if (status === 'APPLIED') return 'Done'
  if (status === 'REJECTED') return 'Couldn’t do this one'
  if (status === 'CANCELLED') return 'Withdrawn'
  return status
}

function when(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function lookName(row: HistoryRow) {
  if (row.source === 'OWNER_REVERT') return 'Restored look'
  return 'Studio design'
}

onMounted(() => {
  void load()
})
</script>

<template>
  <main id="main-content" class="my-page-shell">
    <section class="hero">
      <p class="kicker">My page</p>
      <h1>Tell the studio how your page should feel.</h1>
      <p>Write a note like “goth is up”. A studio agent designs your page from scratch, with its own stylesheet, new art and sections, usually within a day. Page designs are a family and admin feature for now.</p>
    </section>

    <section v-if="!authState.authenticated" class="panel signed-out">
      <h2>Sign in to style your page</h2>
      <p>Your page is the public profile people see in the community.</p>
      <a class="primary" href="/login?returnTo=%2Fmy-page">Sign in or create an account</a>
    </section>

    <div v-else class="studio">
      <section class="panel preview-panel" aria-label="Preview of your page">
        <header class="panel-head">
          <h2>Your page now</h2>
          <a v-if="mine" class="secondary small" :href="`/community/humans/${mine.userId}`">Open my page</a>
        </header>
        <div class="preview-frame">
          <ThemedPage :page-style="mine?.style ?? null" :show-pending="true">
            <div class="preview-card themed-card">
              <span class="preview-avatar themed-chip">{{ (username || '?').slice(0, 1).toUpperCase() }}</span>
              <div>
                <h3>{{ username }}</h3>
                <p class="themed-muted">Building alongside the Rainbow Butterflies community.</p>
              </div>
            </div>
          </ThemedPage>
        </div>
        <p v-if="loading && !mine" class="hint">Loading your page…</p>
        <p v-if="loadError" class="hint bad">{{ loadError }}</p>
        <p v-if="mine && !mine.style" class="hint">You’re on the classic Rainbow look.</p>
      </section>

      <section class="panel note-panel">
        <h2>Leave a note for the studio</h2>
        <div v-if="mine && !eligible" class="locked-note">
          <p class="status-pill">Family and admins</p>
          <p class="hint">Page designs are a family and admin feature for now, so your page keeps the classic Rainbow look. Any looks you had before stay below.</p>
        </div>
        <div v-else-if="openRequest" class="open-note">
          <p class="status-pill" :class="openRequest.status.toLowerCase()">{{ statusLabel(openRequest.status) }}</p>
          <p class="quote">“{{ openRequest.note }}”</p>
          <button
            v-if="openRequest.status === 'PENDING'"
            class="secondary small"
            type="button"
            :disabled="busyId === `cancel-${openRequest.id}`"
            @click="cancelNote(openRequest.id)"
          >
            Withdraw note
          </button>
        </div>
        <form v-else class="note-form" @submit.prevent="sendNote">
          <label for="page-note">What should your page feel like?</label>
          <textarea
            id="page-note"
            v-model="note"
            :maxlength="maxLength"
            rows="4"
            placeholder="Moody purples, candlelight, a little spooky but friendly. Tell the studio what you love: places, colours, music, animals…"
          />
          <div class="ideas" aria-label="Ideas">
            <button v-for="idea in PAGE_NOTE_IDEAS" :key="idea" type="button" class="idea" @click="note = idea">{{ idea }}</button>
          </div>
          <p v-if="noteCheck?.rejected" class="hint bad">{{ noteCheck.rejected }}</p>
          <p v-else class="hint">
            {{ note.length }}/{{ maxLength }} · The more you share about yourself, the more personal the design. Links and code are left out.
          </p>
          <p v-if="mine && !mine.allowance.canRequest" class="hint bad">{{ mine.allowance.reason }}</p>
          <button class="primary" type="submit" :disabled="!canSend">{{ sending ? 'Sending…' : 'Send to the studio' }}</button>
        </form>
        <p v-if="message" class="hint" :class="messageTone" role="status">{{ message }}</p>
      </section>

      <section v-if="pastRequests.length" class="panel">
        <h2>Earlier notes</h2>
        <ul class="note-list">
          <li v-for="item in pastRequests" :key="item.id">
            <div>
              <p class="quote">“{{ item.note }}”</p>
              <p v-if="item.summary" class="hint">{{ item.summary }}</p>
              <p v-if="item.rejectReason" class="hint bad">{{ item.rejectReason }}</p>
            </div>
            <span class="status-pill" :class="item.status.toLowerCase()">{{ statusLabel(item.status) }} · {{ when(item.processedAt || item.createdAt) }}</span>
          </li>
        </ul>
      </section>

      <section class="panel">
        <h2>Looks you can bring back</h2>
        <p v-if="!earlierLooks.length" class="hint">Every look the studio makes is kept here, so you can always go back.</p>
        <ul v-else class="look-list">
          <li v-for="row in earlierLooks" :key="row.id">
            <span class="swatch" :style="{ background: row.background ?? '#fff', borderColor: row.accent ?? '#ccc' }">
              <span :style="{ background: row.accent ?? '#ccc' }" />
            </span>
            <span class="look-name">{{ lookName(row) }}<small v-if="row.mood"> · {{ row.mood }}</small></span>
            <span class="look-date">{{ when(row.createdAt) }}</span>
            <button class="secondary small" type="button" :disabled="busyId === `restore-${row.id}`" @click="restore(row.id)">Use this</button>
          </li>
        </ul>
        <button
          v-if="mine?.style"
          class="secondary"
          type="button"
          :disabled="busyId === 'restore-default'"
          @click="restore('default')"
        >
          Back to the classic look
        </button>
      </section>
    </div>
  </main>
</template>

<style scoped>
*{box-sizing:border-box}
.my-page-shell{min-height:100vh;padding:clamp(18px,4vw,48px);color:#393b57;background:radial-gradient(circle at 9% 4%,rgba(186,230,255,.65),transparent 30rem),radial-gradient(circle at 92% 7%,rgba(235,204,255,.58),transparent 30rem),#f8f7fc}
.hero,.studio,.signed-out{max-width:1080px;margin-left:auto;margin-right:auto}
.hero{margin-bottom:26px}
.kicker{margin:0 0 6px;color:#7b63bd;font-size:.75rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
.hero h1{margin:0;color:#343653;font-size:clamp(2rem,5.4vw,3.6rem);line-height:1;letter-spacing:-.04em}
.hero p:last-child{max-width:720px;margin:12px 0 0;color:#70748a;line-height:1.6}
.studio{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:18px;align-items:start}
.preview-panel{grid-row:span 2}
.panel{padding:22px;border:1px solid rgba(87,76,128,.13);border-radius:24px;background:rgba(255,255,255,.92);box-shadow:0 18px 50px rgba(67,57,100,.07)}
.panel h2{margin:0 0 14px;font-size:1.15rem}
.panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
.panel-head h2{margin:0}
.preview-frame{overflow:hidden;border-radius:18px;border:1px solid #ebe7f1;background:#f8f7fc}
.preview-frame :deep(.themed-page){padding:16px;min-height:320px}
.preview-frame :deep(.banner){margin-bottom:14px}
.preview-card{display:flex;align-items:center;gap:14px;padding:16px;border:1px solid #ebe7f1;border-radius:18px;background:#fff}
.preview-card h3{margin:0;font-size:1.4rem}
.preview-card p{margin:4px 0 0;font-size:.8rem}
.preview-avatar{display:grid;place-items:center;width:58px;height:58px;flex:0 0 58px;border-radius:16px;background:#eee6ff;font-weight:950;font-size:1.4rem}
.note-form{display:grid;gap:10px}
.note-form label{font-weight:800}
textarea{width:100%;padding:12px 14px;border:1px solid #dcd6ea;border-radius:16px;font:inherit;resize:vertical;background:#fff;color:inherit}
textarea:focus{outline:3px solid rgba(123,99,189,.3);border-color:#7b63bd}
.ideas{display:flex;flex-wrap:wrap;gap:6px}
.idea{padding:6px 10px;border:1px solid #e3dcf3;border-radius:999px;background:#f6f2ff;color:#5d4a96;font:inherit;font-size:.74rem;font-weight:750;cursor:pointer}
.idea:hover{background:#ece4ff}
.hint{margin:0;color:#7b7e90;font-size:.78rem;line-height:1.5}
.hint.bad{color:#b0365a}
.hint.good{color:#2f7d5a}
.primary,.secondary{display:inline-flex;align-items:center;justify-content:center;padding:11px 18px;border-radius:999px;font:inherit;font-weight:900;text-decoration:none;cursor:pointer;border:0}
.primary{background:#6954a3;color:#fff}
.primary:disabled,.secondary:disabled{opacity:.5;cursor:not-allowed}
.secondary{background:#f0ebfb;color:#5d4a96}
.small{padding:7px 12px;font-size:.76rem}
.open-note,.locked-note{display:grid;gap:10px;justify-items:start}
.quote{margin:0;font-weight:750;color:#4e5069}
.status-pill{margin:0;padding:4px 10px;border-radius:999px;background:#eef1f6;color:#5f6378;font-size:.7rem;font-weight:850;white-space:nowrap}
.status-pill.pending{background:#fff4d9;color:#8a6212}
.status-pill.claimed{background:#e4f4ff;color:#2f6d92}
.status-pill.applied{background:#e3f7ec;color:#2f7d5a}
.status-pill.rejected{background:#fde8ee;color:#a8344f}
.note-list,.look-list{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:10px}
.note-list li{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:12px;border:1px solid #efebf5;border-radius:16px}
.look-list li{display:grid;grid-template-columns:auto 1fr auto auto;gap:12px;align-items:center;padding:10px 12px;border:1px solid #efebf5;border-radius:16px}
.swatch{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;border:3px solid}
.swatch span{width:12px;height:12px;border-radius:50%}
.look-name{font-weight:800;text-transform:capitalize}
.look-name small{font-weight:600;color:#7b7e90;text-transform:none}
.look-date{color:#8b8ea0;font-size:.74rem}
.signed-out{display:grid;gap:10px;justify-items:start}
.signed-out h2,.signed-out p{margin:0}
@media(max-width:860px){.studio{grid-template-columns:1fr}.preview-panel{grid-row:auto}}
@media(max-width:520px){.look-list li{grid-template-columns:auto 1fr auto}.look-date{display:none}.note-list li{flex-direction:column}}
</style>
