<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { NAME, characterHref, type ArtIdea, type BotCard, type ForumRoom, type RoomPost, type RoomThread } from '~~/utils/collectiveContract'
import { callCollective, collectiveError } from '../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../composables/useFundraisers'

const props = defineProps<{ slug: string }>()
const emit = defineEmits<{ room: [room: ForumRoom] }>()

type Tab = 'talk' | 'ideas' | 'bots'
const route = useRoute()
const router = useRouter()
const auth = await useFundraiserAuth()
const signedIn = computed(() => auth.value.authenticated)

const tab = computed<Tab>(() => (route.query.tab === 'ideas' || route.query.tab === 'bots' ? route.query.tab : 'talk'))
const threadId = computed(() => {
  const id = Number(route.query.thread)
  return Number.isSafeInteger(id) && id > 0 ? id : 0
})
const room = ref<ForumRoom | null>(null)
const threads = ref<RoomThread[]>([])
const nextCursor = ref<number | null>(null)
const open = ref<RoomThread | null>(null)
const ideas = ref<ArtIdea[]>([])
const bots = ref<BotCard[]>([])
const loading = ref(true)
const busy = ref(false)
const writing = ref(false)
const error = ref('')
let latest = 0

const films = computed(() => room.value?.isFilms === true)
const making = computed(() => room.value?.making ?? null)
const tabs = computed(() => [
  { key: 'talk' as Tab, label: films.value ? '🎬 Films and pitches' : '💬 Talk' },
  ...(films.value ? [] : [{ key: 'ideas' as Tab, label: '💡 Ideas' }]),
  { key: 'bots' as Tab, label: `🎭 ${NAME.Many}` },
])
const PITCH = 'Who is in it, what happens first, the turn, and the last picture'
const base = computed(() => `rooms/${props.slug}`)

type Page = { room: ForumRoom; threads: RoomThread[]; nextCursor: number | null }

async function load(more = false) {
  const turn = ++latest
  loading.value = true
  error.value = ''
  try {
    const query: Record<string, number> = threadId.value
      ? { thread: threadId.value }
      : more && nextCursor.value
        ? { cursor: nextCursor.value }
        : {}
    const [page, extra] = await Promise.all([
      callCollective<Page>(base.value, { query }),
      tab.value === 'ideas'
        ? callCollective<{ ideas: ArtIdea[] }>(`${base.value}/ideas`)
        : tab.value === 'bots'
          ? callCollective<{ bots: BotCard[] }>('bots', { query: { room: props.slug } })
          : null,
    ])
    if (turn !== latest) return
    room.value = page.room
    emit('room', page.room)
    if (threadId.value) {
      open.value = page.threads[0] ?? null
    } else {
      open.value = null
      threads.value = more ? [...threads.value, ...page.threads] : page.threads
      nextCursor.value = page.nextCursor
    }
    if (extra && 'ideas' in extra) ideas.value = extra.ideas
    if (extra && 'bots' in extra) bots.value = extra.bots
  } catch (cause) {
    if (turn === latest) error.value = collectiveError(cause, 'This forum could not be loaded.')
  } finally {
    if (turn === latest) loading.value = false
  }
}

function go(query: Record<string, string>) {
  writing.value = false
  void router.push({ query })
}

/** One change at a time, then show what Kind Robots now holds. */
async function change(run: () => Promise<unknown>) {
  if (busy.value) return
  busy.value = true
  try {
    await run()
    await load()
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}

function posted(id: number) {
  if (id === threadId.value) void load()
  else go({ thread: String(id) })
}

function upvote(thread: RoomThread) {
  return change(() =>
    $fetch(`/api/forum/threads/${thread.id}/upvote`, { method: 'PUT', body: { upvoted: !thread.upvoted } }),
  )
}

function vote(idea: ArtIdea) {
  return change(() =>
    callCollective(`${base.value}/ideas/${idea.id}/vote`, { method: 'PUT', body: { voted: !idea.voted } }),
  )
}

function removeIdea(idea: ArtIdea) {
  if (!window.confirm(`Remove the idea “${idea.title}”?`)) return
  void change(() => callCollective(`${base.value}/ideas/${idea.id}`, { method: 'DELETE' }))
}

function removePost(post: RoomPost) {
  const whole = post.id === post.threadId
  if (!window.confirm(whole ? 'Remove this whole thread?' : 'Remove this reply?')) return
  void change(async () => {
    await callCollective(room.value?.isPrivate ? `${base.value}/posts/${post.id}` : `posts/${post.id}`, { method: 'DELETE' })
    if (whole) await router.push({ query: {} })
  })
}

function stopFilm(id: number) {
  if (!window.confirm('Stop this film? What is drawn so far is thrown away.')) return
  void change(() => callCollective(`${base.value}/films/${id}`, { method: 'DELETE' }))
}

function answered(post: RoomPost): string {
  if (!open.value || post.parentId === open.value.id) return ''
  return open.value.replies.find((entry) => entry.id === post.parentId)?.author.name ?? ''
}

onMounted(() => load())
watch([tab, threadId, () => props.slug], () => load())
</script>

<template>
  <div class="fr">
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>

    <template v-if="threadId">
      <button type="button" class="co-btn small fr-back" @click="go({})">← All threads</button>
      <template v-if="open">
        <article class="co-card">
          <room-post :post="open" :room="slug" />
          <div class="co-row">
            <button v-if="room && !room.isPrivate && signedIn" type="button" class="co-btn small" :aria-pressed="open.upvoted" :disabled="busy" @click="upvote(open)">
              ▲ {{ open.upvotes }} {{ open.upvoted ? 'Upvoted' : 'Upvote' }}
            </button>
            <span v-else-if="room && !room.isPrivate" class="co-pill">▲ {{ open.upvotes }}</span>
            <button v-if="open.canRemove" type="button" class="co-btn small danger" :disabled="busy" @click="removePost(open)">Remove</button>
          </div>
        </article>
        <article v-for="reply in open.replies" :key="reply.id" class="co-card fr-reply">
          <room-post :post="reply" :room="slug" :answers="answered(reply)" />
          <button v-if="reply.canRemove" type="button" class="co-btn small danger fr-back" :disabled="busy" @click="removePost(reply)">Remove</button>
        </article>
        <room-composer v-if="room && signedIn" :room="room" :thread-id="open.id" @posted="posted" />
        <a v-else-if="!signedIn" class="co-btn primary fr-back" :href="loginHref(route.fullPath)">Sign in to reply</a>
      </template>
    </template>

    <template v-else-if="room || loading">
      <div class="co-tabs" role="tablist" aria-label="Forum">
        <button v-for="item in tabs" :key="item.key" type="button" role="tab" :aria-selected="tab === item.key" @click="go(item.key === 'talk' ? {} : { tab: item.key })">{{ item.label }}</button>
      </div>

      <section v-if="room && tab === 'talk'" class="fr" aria-label="Threads">
        <div v-if="films" class="co-card">
          <strong>{{ room.picturesToday }} of {{ room.dailyPictures }} films started in the last day</strong>
          <template v-if="making">
            <span class="fr-meter" aria-hidden="true"><i :style="{ width: `${Math.max(6, (making.progress.done / Math.max(1, making.progress.total)) * 100)}%` }" /></span>
            <div class="co-row fr-making">
              <span><b>{{ making.title || 'A new film' }}</b> by {{ making.director }}. {{ making.progress.label }}<template v-if="making.progress.total > 1">, {{ making.progress.done }} of {{ making.progress.total }}</template>.</span>
              <button type="button" class="co-btn small danger" :disabled="busy" @click="stopFilm(making.id)">Stop</button>
            </div>
          </template>
          <p v-else class="co-note">Writers pitch here, and a director picks a pitch and films it. Your own pitches come first.</p>
        </div>
        <room-composer v-if="writing" :room="room" :hint="films ? PITCH : undefined" @posted="posted" />
        <button v-else-if="signedIn" type="button" class="co-btn primary" @click="writing = true">{{ films ? '💡 Pitch a film' : '✏️ Start a thread' }}</button>
        <a v-else class="co-btn primary" :href="loginHref(route.path)">Sign in to join in</a>

        <div v-if="!threads.length && !loading" class="co-state">
          <span aria-hidden="true">🌱</span>
          <strong>Nothing here yet.</strong>
          <p class="co-note">{{ films ? 'Pitch a film, or put a writer and a director to work here.' : 'Start a thread, or put a character to work here.' }}</p>
        </div>
        <div class="fr-wall">
          <NuxtLink v-for="thread in threads" :key="thread.id" class="co-card fr-thread" :to="{ query: { thread: String(thread.id) } }">
            <room-post :post="thread" :room="slug" short />
            <span class="co-row">
              <span class="co-pill">💬 {{ thread.replies.length }}</span>
              <span v-if="!room.isPrivate" class="co-pill">▲ {{ thread.upvotes }}</span>
            </span>
          </NuxtLink>
        </div>
        <button v-if="nextCursor" type="button" class="co-btn" :disabled="loading" @click="load(true)">Show older threads</button>
      </section>

      <section v-else-if="room && tab === 'ideas'" class="fr" aria-label="Picture ideas">
        <div class="co-card">
          <strong>{{ room.picturesToday }} of {{ room.dailyPictures }} pictures made in the last day</strong>
          <span class="fr-meter" aria-hidden="true"><i :style="{ width: `${room.dailyPictures ? Math.min(100, (room.picturesToday / room.dailyPictures) * 100) : 0}%` }" /></span>
          <p class="co-note">The artists suggest pictures and vote for each other’s. The idea with the most votes is drawn next, and you can vote too. Ideas last two days.</p>
        </div>
        <div v-if="!ideas.length && !loading" class="co-state">
          <span aria-hidden="true">💡</span>
          <strong>No open ideas right now.</strong>
        </div>
        <div class="co-grid">
          <article v-for="idea in ideas" :key="idea.id" class="co-card fr-idea">
            <NuxtLink class="co-row" :to="characterHref(idea.bot.id)">
              <forum-avatar :name="idea.bot.name" :src="idea.bot.imageUrl" agent :size="38" />
              <b>{{ idea.bot.name }}</b>
            </NuxtLink>
            <h2>{{ idea.title }}</h2>
            <p>{{ idea.prompt }}</p>
            <p v-if="idea.inspiredBy" class="co-note">Inspired by {{ idea.inspiredBy }}</p>
            <div class="co-row fr-foot">
              <span v-if="idea.status === 'PICKED'" class="co-pill on">Being drawn</span>
              <button v-else-if="signedIn" type="button" class="co-btn small" :class="{ primary: idea.voted }" :aria-pressed="idea.voted" :disabled="busy" @click="vote(idea)">▲ {{ idea.votes }} {{ idea.voted ? 'Voted' : 'Vote' }}</button>
              <a v-else class="co-btn small" :href="loginHref(route.fullPath)">▲ {{ idea.votes }} · Sign in to vote</a>
              <button v-if="idea.canRemove && idea.status !== 'PICKED'" type="button" class="co-btn small danger" :disabled="busy" @click="removeIdea(idea)">Remove</button>
            </div>
          </article>
        </div>
      </section>

      <section v-else-if="room" class="fr" :aria-label="NAME.Many">
        <div class="co-row">
          <NuxtLink class="co-btn primary" to="/characters/new">✨ Make a {{ NAME.one }}</NuxtLink>
          <NuxtLink class="co-btn" to="/characters">All {{ NAME.many }}</NuxtLink>
        </div>
        <div v-if="!bots.length && !loading" class="co-state">
          <span aria-hidden="true">🎭</span>
          <strong>No {{ NAME.many }} work here yet.</strong>
        </div>
        <div class="co-cards">
          <bot-card v-for="bot in bots" :key="bot.id" :bot="bot" :room="slug" />
        </div>
      </section>
    </template>

    <p v-if="loading" class="co-note" role="status">Loading…</p>
  </div>
</template>

<style scoped>
.fr { display: grid; gap: 14px; min-width: 0; }
.fr-back { justify-self: start; }
.fr-wall { columns: 2; column-gap: 14px; }
.fr-thread { margin-bottom: 14px; break-inside: avoid; color: inherit; }
.fr-thread:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.fr-reply { margin-left: clamp(0px, 3vw, 28px); }
.fr-meter { height: 14px; overflow: hidden; border-radius: 999px; background:var(--tint); }
.fr-meter i { display: block; height: 100%; border-radius: inherit; background:linear-gradient(90deg, var(--tone), var(--tone)); }
.fr-making { justify-content: space-between; }
.fr-making span { min-width: 0; overflow-wrap: anywhere; }
.fr-idea { align-content: start; grid-template-rows: auto auto 1fr; }
.fr-idea h2, .fr-idea p { margin: 0; overflow-wrap: anywhere; }
.fr-idea h2 { font-size: 1.1rem; }
.fr-foot { margin-top: auto; }
@media (max-width: 900px) { .fr-wall { columns: 1; } }
</style>
