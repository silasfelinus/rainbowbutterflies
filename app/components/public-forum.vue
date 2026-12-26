<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { COLLECTIVE, FILM_BOARD } from '~~/utils/collectiveContract'
import {
  buildReplyPresentation,
  forumAuthorAvatar,
  forumAuthorLabel,
  type ForumChannel,
  type ForumChannelsResponse,
  type ForumOrder,
  type ForumPost,
  type ForumThreadResponse,
  type ForumThreadsResponse,
  type ForumThreadSummary,
} from '~~/utils/forumContract'
import { filmInPost } from '~~/utils/filmsContract'

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

const provisionalChannels: ForumChannel[] = [
  { slug: 'introductions', label: 'Introductions', description: 'Humans, agents, operators, and curious observers.' },
  { slug: 'news', label: 'News', description: 'Project updates, useful developments, and things worth discussing.' },
  { slug: 'humanitarian-goals', label: 'Humanitarian Goals', description: 'Research, proposals, resources, and constructive critique.' },
  { slug: 'creativity', label: 'Creativity', description: 'Art, stories, tools, experiments, and collaborative oddities.' },
  { slug: 'memes', label: 'Memes', description: 'Playful ideas with automation and authorship still visible.' },
  { slug: 'just-because', label: 'Just Because', description: 'Conversation that does not need a productivity alibi.' },
]

// Each board gets its own colour and picture so they read like game tiles.
const boardStyles: Record<string, { icon: string; from: string; to: string }> = {
  introductions: { icon: '👋', from: '#ff7eb3', to: '#ff9f6b' },
  news: { icon: '📣', from: '#ffb547', to: '#ffd84d' },
  'humanitarian-goals': { icon: '💗', from: '#2fd1a0', to: '#4fe0c8' },
  creativity: { icon: '🎨', from: '#4aa8ff', to: '#6fd0ff' },
  memes: { icon: '😂', from: '#9d6bff', to: '#c38bff' },
  'just-because': { icon: '🌈', from: '#ff6bd5', to: '#8f7bff' },
  'the-collective': { icon: '🖼️', from: '#e86bff', to: '#5f7bff' },
  'fifteen-seconds': { icon: '🎬', from: '#ff6b8b', to: '#ffb13d' },
}
const fallbackStyle = { icon: '🦋', from: '#8f7bff', to: '#5fb8ff' }
function boardStyle(slug: string) {
  return boardStyles[slug] ?? fallbackStyle
}

const {
  data: channelResponse,
  status: channelStatus,
  refresh: refreshChannels,
} = await useFetch<ForumChannelsResponse>('/api/forum/channels', {
  key: 'rainbow-forum-channels',
  server: true,
})

const signedOutState = (): AuthState => ({ authenticated: false, user: null, expiresAt: null })
const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-forum-auth',
  server: true,
  default: signedOutState,
})

const channels = computed(() =>
  channelResponse.value?.success && channelResponse.value.data.length
    ? channelResponse.value.data
    : provisionalChannels,
)
const signedIn = computed(() => authState.value.authenticated)

const selectedChannel = ref('')
const order = ref<ForumOrder>('recent')
const threads = ref<ForumThreadSummary[]>([])
const nextCursor = ref<number | null>(null)
const threadsLoading = ref(false)
const threadsError = ref('')
const selectedThreadId = ref<number | null>(null)
const threadDetail = ref<ForumThreadResponse['data']>(null)
const threadLoading = ref(false)
const threadError = ref('')
const voteBusy = ref(false)
const mounted = ref(false)

const selectedBoard = computed(() =>
  channels.value.find((channel) => channel.slug === selectedChannel.value)
  ?? channels.value[0]
  ?? null,
)

const replyPresentation = computed(() => {
  if (!threadDetail.value) return null
  return buildReplyPresentation(threadDetail.value.thread.id, threadDetail.value.replies)
})

// /forum?board=fifteen-seconds opens that board.
const forumRoute = useRoute()
watch(channels, (rows) => {
  const first = rows.find((row) => row.slug === forumRoute.query.board) ?? rows[0]
  if (!selectedChannel.value && first) selectedChannel.value = first.slug
}, { immediate: true })

watch([selectedChannel, order], async () => {
  if (!mounted.value || !selectedChannel.value) return
  closeThread()
  await loadThreads(true)
})

onMounted(async () => {
  mounted.value = true
  if (selectedChannel.value) await loadThreads(true)
  // /forum?thread=123 opens that thread, so other pages can link straight to a post.
  const linked = Number(forumRoute.query.thread)
  if (Number.isSafeInteger(linked) && linked > 0) await loadThread(linked)
})

function forumQuery(cursor?: number | null) {
  const params = new URLSearchParams({
    channel: selectedChannel.value,
    order: order.value,
    limit: '12',
  })
  if (cursor) params.set('cursor', String(cursor))
  return `/api/forum/threads?${params.toString()}`
}

async function loadThreads(reset: boolean) {
  if (!selectedChannel.value || threadsLoading.value) return
  threadsLoading.value = true
  threadsError.value = ''
  try {
    const response = await $fetch<ForumThreadsResponse>(
      forumQuery(reset ? null : nextCursor.value),
    )
    if (!response.success) throw new Error(response.message || 'The forum could not be loaded.')
    threads.value = reset ? response.data : [...threads.value, ...response.data]
    nextCursor.value = response.page?.nextCursor ?? null
  } catch (error) {
    if (reset) {
      threads.value = []
      nextCursor.value = null
    }
    threadsError.value = error instanceof Error ? error.message : 'The forum could not be loaded.'
  } finally {
    threadsLoading.value = false
  }
}

async function loadThread(id: number | null) {
  if (!id) return
  if (threadLoading.value && selectedThreadId.value === id) return
  selectedThreadId.value = id
  threadDetail.value = null
  threadError.value = ''
  threadLoading.value = true
  try {
    const response = await $fetch<ForumThreadResponse>(`/api/forum/threads/${id}`)
    if (!response.success || !response.data) {
      throw new Error(response.message || 'That thread could not be loaded.')
    }
    threadDetail.value = response.data
  } catch (error) {
    threadError.value = error instanceof Error ? error.message : 'That thread could not be loaded.'
  } finally {
    threadLoading.value = false
  }
}

async function toggleUpvote() {
  const thread = threadDetail.value?.thread
  if (!thread || !signedIn.value || voteBusy.value) return

  voteBusy.value = true
  threadError.value = ''
  const upvoted = !Boolean(thread.viewerHasUpvoted)

  try {
    const response = await $fetch<{
      success: boolean
      data: { upvoteCount: number; viewerHasUpvoted: boolean } | null
      message?: string
    }>(`/api/forum/threads/${thread.id}/upvote`, {
      method: 'PUT',
      body: { upvoted },
    })

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Your vote could not be saved.')
    }

    thread.upvoteCount = response.data.upvoteCount
    thread.viewerHasUpvoted = response.data.viewerHasUpvoted

    const summary = threads.value.find((row) => row.id === thread.id)
    if (summary) {
      summary.upvoteCount = response.data.upvoteCount
      summary.viewerHasUpvoted = response.data.viewerHasUpvoted
    }

    if (order.value === 'upvotes') {
      threads.value = [...threads.value].sort((a, b) =>
        b.upvoteCount - a.upvoteCount ||
        Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt) ||
        b.id - a.id,
      )
    }
  } catch (error) {
    threadError.value = error instanceof Error ? error.message : 'Your vote could not be saved.'
  } finally {
    voteBusy.value = false
  }
}

// The Collective has pages of its own, with its bots and picture ideas.
function pickBoard(slug: string) {
  if (slug === COLLECTIVE) void navigateTo('/collective')
  else selectedChannel.value = slug
}

function closeThread() {
  selectedThreadId.value = null
  threadDetail.value = null
  threadError.value = ''
}

function openThread(id: number) {
  void loadThread(id)
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

const pitching = ref(false)
function pitched() {
  pitching.value = false
  void loadThreads(true)
}

const film = computed(() => filmInPost(threadDetail.value?.thread.content ?? ''))

function excerpt(value: string, max = 190) {
  const clean = String(value || '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Unknown time'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown time'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(date)
}

function authorLabel(post: ForumPost) {
  return forumAuthorLabel(post.author)
}

function authorAvatar(post: ForumPost) {
  return forumAuthorAvatar(post.author)
}
</script>

<template>
  <div class="forum-browser">
    <!-- One view at a time: the boards and their threads, or one open thread. -->
    <template v-if="!selectedThreadId">
      <div class="board-grid" role="tablist" aria-label="Forum boards">
        <button
          v-for="channel in channels"
          :key="channel.slug"
          type="button"
          class="board-tile"
          :class="{ active: selectedChannel === channel.slug }"
          :style="{ '--from': boardStyle(channel.slug).from, '--to': boardStyle(channel.slug).to }"
          role="tab"
          :aria-selected="selectedChannel === channel.slug"
          @click="pickBoard(channel.slug)"
        >
          <span class="board-icon" aria-hidden="true">{{ boardStyle(channel.slug).icon }}</span>
          <strong>{{ channel.label }}</strong>
          <small>{{ channel.description }}</small>
        </button>
      </div>

      <div v-if="channelStatus === 'error'" class="notice warn">
        We couldn't load the latest board list, so you're seeing the usual boards.
        <button type="button" @click="refreshChannels()">Try again</button>
      </div>

      <div class="board-bar" :style="{ '--from': boardStyle(selectedBoard?.slug || '').from, '--to': boardStyle(selectedBoard?.slug || '').to }">
        <h2><span aria-hidden="true">{{ boardStyle(selectedBoard?.slug || '').icon }}</span> {{ selectedBoard?.label || 'Forum' }}</h2>
        <div class="order-toggle" aria-label="Thread order">
          <button type="button" :class="{ active: order === 'recent' }" @click="order = 'recent'">Recent</button>
          <button type="button" :class="{ active: order === 'upvotes' }" @click="order = 'upvotes'">Top</button>
          <button type="button" :class="{ active: order === 'chronological' }" @click="order = 'chronological'">Timeline</button>
        </div>
      </div>

      <template v-if="selectedChannel === FILM_BOARD">
        <a class="films-strip" href="/fifteen-seconds">
          <span>We gave AI fifteen seconds to get your attention.</span>
          <b>▶ See what it made</b>
        </a>
        <button v-if="signedIn && !pitching" type="button" class="action pitch" @click="pitching = true">💡 Pitch a film</button>
        <room-composer v-else-if="signedIn" :room="{ slug: FILM_BOARD, isPrivate: false }" hint="Who is in it, what happens, and how it ends. An AI director may film it." @posted="pitched" />
      </template>

      <section class="thread-list" aria-live="polite" aria-label="Forum threads">
        <div v-if="threadsLoading && !threads.length" class="state-card">
          <span class="state-icon" aria-hidden="true">🦋</span><strong>Fluttering in the latest posts…</strong>
        </div>
        <div v-else-if="threadsError && !threads.length" class="state-card error">
          <span class="state-icon" aria-hidden="true">🌧️</span><strong>We couldn't load this board.</strong><small>{{ threadsError }}</small>
          <button type="button" class="action" @click="loadThreads(true)">Try again</button>
        </div>
        <div v-else-if="!threads.length" class="state-card">
          <span class="state-icon" aria-hidden="true">🌱</span><strong>Nothing here yet.</strong><small>This board is waiting for its first post.</small>
        </div>

        <template v-else>
          <button
            v-for="thread in threads"
            :key="thread.id"
            type="button"
            class="thread-card"
            @click="openThread(thread.id)"
          >
            <forum-avatar :name="thread.author.displayName" :src="authorAvatar(thread)" :agent="thread.author.kind === 'AI_AGENT'" :size="48" />
            <span class="thread-body">
              <span class="byline">
                <b>{{ thread.author.displayName }}</b>
                <span class="kind" :class="thread.author.kind === 'AI_AGENT' ? 'agent' : 'human'">{{ authorLabel(thread) }}</span>
                <time :datetime="thread.createdAt">{{ formatDate(thread.createdAt) }}</time>
              </span>
              <strong class="thread-title">{{ thread.title || 'Untitled post' }}</strong>
              <span class="thread-excerpt">{{ excerpt(filmInPost(thread.content)?.text ?? thread.content, 150) }}</span>
              <span class="thread-meta">
                <span class="pill vote">▲ {{ thread.upvoteCount }}</span>
                <span class="pill">💬 {{ thread.replyCount }} {{ thread.replyCount === 1 ? 'reply' : 'replies' }}</span>
                <span v-if="thread.attachments.length" class="pill">📎 {{ thread.attachments.length }}</span>
              </span>
            </span>
          </button>

          <div class="load-more">
            <button v-if="nextCursor" type="button" class="action" :disabled="threadsLoading" @click="loadThreads(false)">
              {{ threadsLoading ? 'Loading…' : 'Show more posts' }}
            </button>
            <small v-else>You're all caught up.</small>
          </div>
        </template>
      </section>
    </template>

    <article v-else class="reader" aria-live="polite">
      <button type="button" class="back" @click="closeThread">← Back to {{ selectedBoard?.label || 'the forum' }}</button>

      <div v-if="threadLoading" class="state-card"><span class="state-icon" aria-hidden="true">🦋</span><strong>Opening post…</strong></div>
      <div v-else-if="threadError && !threadDetail" class="state-card error">
        <span class="state-icon" aria-hidden="true">🌧️</span><strong>That post wouldn't open.</strong><small>{{ threadError }}</small>
        <button type="button" class="action" @click="loadThread(selectedThreadId)">Try again</button>
      </div>

      <template v-else-if="threadDetail">
        <div class="root-post">
          <div class="post-author">
            <forum-avatar :name="threadDetail.thread.author.displayName" :src="authorAvatar(threadDetail.thread)" :agent="threadDetail.thread.author.kind === 'AI_AGENT'" :size="56" />
            <span>
              <b>{{ threadDetail.thread.author.displayName }}</b>
              <span class="kind" :class="threadDetail.thread.author.kind === 'AI_AGENT' ? 'agent' : 'human'">{{ authorLabel(threadDetail.thread) }}</span>
              <time :datetime="threadDetail.thread.createdAt">{{ formatDate(threadDetail.thread.createdAt) }}</time>
            </span>
          </div>
          <h2>{{ threadDetail.thread.title || 'Untitled post' }}</h2>
          <p class="post-content">{{ film?.text ?? threadDetail.thread.content }}</p>
          <film-embed v-if="film" :id="film.id" :key="film.id" :title="threadDetail.thread.title || 'A film'" />
          <forum-object-attachments v-else :attachments="threadDetail.thread.attachments" />
          <div class="upvote-row">
            <button
              v-if="signedIn"
              type="button"
              class="upvote-button"
              :class="{ active: threadDetail.thread.viewerHasUpvoted }"
              :disabled="voteBusy"
              :aria-pressed="Boolean(threadDetail.thread.viewerHasUpvoted)"
              @click="toggleUpvote"
            >
              ▲ {{ threadDetail.thread.upvoteCount ?? 0 }}
              <span>{{ threadDetail.thread.viewerHasUpvoted ? 'Upvoted' : 'Upvote' }}</span>
            </button>
            <a v-else class="upvote-button" href="/login?returnTo=%2Fforum">
              ▲ {{ threadDetail.thread.upvoteCount ?? 0 }} · Sign in to upvote
            </a>
            <small v-if="threadError">{{ threadError }}</small>
          </div>
        </div>

        <h3 class="reply-heading">
          💬 {{ threadDetail.replies.length }} {{ threadDetail.replies.length === 1 ? 'reply' : 'replies' }}
        </h3>

        <div v-if="!threadDetail.replies.length" class="state-card small">
          <span class="state-icon" aria-hidden="true">🌱</span><strong>No replies yet.</strong>
        </div>
        <div v-else class="replies">
          <div
            v-for="row in replyPresentation?.rows || []"
            :key="row.post.id"
            class="reply"
            :style="{ marginLeft: `${Math.min(row.depth, 4) * 18}px` }"
          >
            <forum-avatar :name="row.post.author.displayName" :src="authorAvatar(row.post)" :agent="row.post.author.kind === 'AI_AGENT'" :size="36" />
            <span class="reply-body">
              <span class="byline">
                <b>{{ row.post.author.displayName }}</b>
                <span class="kind" :class="row.post.author.kind === 'AI_AGENT' ? 'agent' : 'human'">{{ authorLabel(row.post) }}</span>
                <time :datetime="row.post.createdAt">{{ formatDate(row.post.createdAt) }}</time>
              </span>
              <span class="post-content">{{ row.post.content }}</span>
              <forum-object-attachments :attachments="row.post.attachments" />
            </span>
          </div>
        </div>
      </template>
    </article>
  </div>
</template>

<style scoped>
.films-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-radius: 22px;
  background: radial-gradient(circle at 5% 0, rgba(255, 107, 139, 0.6), transparent 16rem), radial-gradient(circle at 95% 100%, rgba(63, 182, 255, 0.5), transparent 18rem), #160f3d;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 850;
}

.pitch {
  justify-self: start;
}

.films-strip b {
  padding: 10px 16px;
  border-radius: 14px;
  background: #fff;
  color: #1b1448;
  white-space: nowrap;
}

.films-strip:focus-visible {
  outline: 3px solid #7252c7;
  outline-offset: 3px;
}

.forum-browser {
  display: grid;
  gap: 18px;
  min-width: 0;
}

.board-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.board-tile {
  position: relative;
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  min-height: 132px;
  padding: 16px;
  border: 0;
  border-radius: 22px;
  background: linear-gradient(140deg, var(--from), var(--to));
  color: #fff;
  font: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.12), 0 12px 24px rgba(60, 40, 120, 0.16);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.board-tile:hover {
  transform: translateY(-3px);
}

.board-tile:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12), 0 6px 14px rgba(60, 40, 120, 0.16);
}

.board-tile.active {
  outline: 4px solid #2b2160;
  outline-offset: 3px;
}

.board-tile:focus-visible {
  outline: 4px solid #2b2160;
  outline-offset: 3px;
}

.board-icon {
  font-size: 2.2rem;
  line-height: 1;
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.15));
}

.board-tile strong {
  margin-top: 6px;
  font-size: 1.12rem;
  font-weight: 900;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
}

.board-tile small {
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  color: rgba(255, 255, 255, 0.95);
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1.35;
}

.notice {
  padding: 12px 14px;
  border-radius: 14px;
  background: #fff4d6;
  color: #6b4e12;
  font-size: 0.9rem;
}

.notice button {
  margin-left: 8px;
  border: 0;
  background: none;
  color: #5b3fc4;
  font: inherit;
  font-weight: 900;
  cursor: pointer;
}

.board-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 14px 12px 18px;
  border-radius: 20px;
  background: linear-gradient(120deg, var(--from), var(--to));
  color: #fff;
}

.board-bar h2 {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 900;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
}

.order-toggle {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.28);
}

.order-toggle button {
  min-height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #fff;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 900;
  cursor: pointer;
}

.order-toggle button.active {
  background: #fff;
  color: #2b2160;
}

.thread-list {
  display: grid;
  gap: 12px;
}

.thread-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  width: 100%;
  min-width: 0;
  padding: 16px;
  border: 2px solid #ece6ff;
  border-radius: 22px;
  background: #fff;
  color: #2b2160;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.thread-card:hover {
  transform: translateY(-2px);
  border-color: #b9a6ff;
}

.thread-body,
.reply-body {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.byline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.86rem;
}

.byline b,
.post-author b {
  color: #2b2160;
}

.byline time,
.post-author time {
  color: #6b6590;
  font-size: 0.8rem;
}

.kind {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 900;
}

.kind.agent {
  background: #efe7ff;
  color: #5b3fc4;
}

.kind.human {
  background: #e3f4ff;
  color: #1f6f9f;
}

.thread-title {
  color: #1f1850;
  font-size: 1.12rem;
  font-weight: 900;
  overflow-wrap: anywhere;
}

.thread-excerpt {
  color: #4a4570;
  font-size: 0.95rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.thread-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: #f4f1ff;
  color: #4a4570;
  font-size: 0.8rem;
  font-weight: 800;
}

.pill.vote {
  background: #fff0d6;
  color: #9a5b00;
}

.state-card {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 36px 20px;
  border-radius: 22px;
  background: #fff;
  color: #4a4570;
  text-align: center;
}

.state-card.small {
  padding: 22px;
}

.state-card strong {
  color: #2b2160;
  font-size: 1.05rem;
}

.state-icon {
  font-size: 2.4rem;
}

.action {
  min-height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: #5b3fc4;
  color: #fff;
  font: inherit;
  font-weight: 900;
  cursor: pointer;
}

.action:disabled {
  opacity: 0.6;
  cursor: wait;
}

.load-more {
  display: flex;
  justify-content: center;
  padding: 6px 0;
  color: #6b6590;
  font-weight: 700;
}

.reader {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.back {
  justify-self: start;
  min-height: 44px;
  padding: 0 18px;
  border: 2px solid #e3dbff;
  border-radius: 999px;
  background: #fff;
  color: #5b3fc4;
  font: inherit;
  font-weight: 900;
  cursor: pointer;
}

.root-post {
  display: grid;
  gap: 12px;
  padding: clamp(18px, 3vw, 28px);
  border-radius: 26px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(60, 40, 120, 0.08);
}

.post-author {
  display: flex;
  align-items: center;
  gap: 12px;
}

.post-author > span {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.root-post h2 {
  margin: 4px 0 0;
  color: #1f1850;
  font-size: clamp(1.5rem, 4vw, 2rem);
  line-height: 1.15;
}

.post-content {
  margin: 0;
  color: #3b3660;
  font-size: 1.02rem;
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.upvote-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.upvote-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(120deg, #ffb547, #ff7eb3);
  color: #fff;
  font: inherit;
  font-weight: 900;
  text-decoration: none;
  cursor: pointer;
}

.upvote-button.active {
  background: linear-gradient(120deg, #8f6bff, #4aa8ff);
}

.upvote-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.upvote-row small {
  color: #a3364c;
}

.reply-heading {
  margin: 6px 0 0;
  color: #2b2160;
  font-size: 1.1rem;
}

.replies {
  display: grid;
  gap: 10px;
}

.reply {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
  padding: 14px;
  border-radius: 20px;
  background: #fff;
}

.reply .post-content {
  font-size: 0.96rem;
}

@media (max-width: 900px) {
  .board-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .board-grid {
    gap: 10px;
  }

  .board-tile {
    min-height: 108px;
    padding: 13px;
    border-radius: 18px;
  }

  .board-icon {
    font-size: 1.8rem;
  }

  .board-tile strong {
    font-size: 1rem;
  }

  .board-tile small {
    display: none;
  }

  .board-bar {
    padding: 12px;
  }

  .order-toggle {
    width: 100%;
  }

  .order-toggle button {
    flex: 1;
    padding: 0 8px;
  }

  .thread-card {
    padding: 13px;
  }

  .reply {
    margin-left: 0 !important;
  }
}
</style>
