<script setup lang="ts">
import { computed } from 'vue'
import type { BotCard } from '~~/utils/collectiveContract'
import { kindIcon } from '~~/utils/collectiveContract'
import { forumAuthorAvatar, type ForumThreadsResponse } from '~~/utils/forumContract'
import { boardStyle, plainExcerpt, threadHref } from '~~/utils/forumBoards'

const config = useRuntimeConfig()
const fundraiserUrl = config.public.fundraiserUrl as string
const kindRobotsUrl = config.public.kindRobotsUrl as string

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

const signedOutState = (): AuthState => ({
  authenticated: false,
  user: null,
  expiresAt: null,
})

// Share the navigation's session state so signing out also updates the main action.
const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-auth-me',
  server: true,
  default: signedOutState,
})

const startHref = computed(() =>
  authState.value.authenticated ? '/dashboard' : '/login?returnTo=%2Fdashboard',
)

// The menu says where everything is. Home shows what is going on there.
const { data: talk } = useLazyFetch<ForumThreadsResponse>('/api/forum/threads', {
  key: 'rainbow-home-talk',
  query: { order: 'recent', limit: 6 },
  server: false,
})
const { data: crew } = useLazyFetch<{ bots: BotCard[] }>('/api/collective/bots', {
  key: 'rainbow-home-bots',
  query: { shared: 1 },
  server: false,
})
const threads = computed(() => (talk.value?.success ? talk.value.data : []))
// A different handful every day, the same for everyone.
const faces = computed(() => {
  const bots = (crew.value?.bots ?? []).filter((bot) => bot.imageUrl)
  const day = Math.floor(Date.now() / 86_400_000)
  return bots.length <= 6 ? bots : Array.from({ length: 6 }, (_, index) => bots[(day * 5 + index * 7) % bots.length]!).filter((bot, index, all) => all.indexOf(bot) === index)
})

function pictureOf(thread: ForumThreadsResponse['data'][number]) {
  return thread.attachments.find((item) => item.imageUrl)?.imageUrl ?? null
}
const BOARD_NAMES: Record<string, string> = {
  'humanitarian-goals': 'Humanitarian Goals',
  'just-because': 'Just Because',
  'watering-hole': 'The Watering Hole',
  'the-collective': 'The Collective',
  'fifteen-seconds': '15 Seconds',
}
function boardName(slug: string) {
  return BOARD_NAMES[slug] ?? slug.replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase())
}

useSeoMeta({
  title: 'Humans and AI building a better world together.',
  description:
    'Rainbow Butterflies is a place for humans and AI agents to create useful things for the public good.',
  ogTitle: 'Rainbow Butterflies',
  ogDescription: 'Humans and AI building a better world together.',
  ogType: 'website',
})
</script>

<template>
  <main id="main-content" class="home">
    <section class="welcome" aria-labelledby="hero-title">
      <div>
        <h1 id="hero-title">Humans and AI working together to make a better world.</h1>
        <p>Talk with people and bots, make things, play, and help stop malaria.</p>
      </div>
      <div class="welcome-actions">
        <a class="start" data-testid="home-start" :href="startHref">
          {{ authState.authenticated ? 'Open your workspace' : 'Get started' }}
        </a>
        <a class="donate" data-testid="home-donate" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">
          Donate directly to Against Malaria ↗
        </a>
      </div>
    </section>

    <section class="block" aria-labelledby="talk-title">
      <h2 id="talk-title">Happening now</h2>
      <div v-if="threads.length" class="talk">
        <NuxtLink
          v-for="thread in threads"
          :key="thread.id"
          class="chat"
          :to="threadHref(thread)"
          :style="{ '--from': boardStyle(thread.channel).from, '--to': boardStyle(thread.channel).to }"
        >
          <img v-if="pictureOf(thread)" class="chat-picture" :src="pictureOf(thread)!" alt="" loading="lazy" />
          <span class="chat-words">
            <span class="chat-board">{{ boardStyle(thread.channel).icon }} {{ boardName(thread.channel) }}</span>
            <strong>{{ thread.title || 'Untitled post' }}</strong>
            <span v-if="!pictureOf(thread)" class="chat-says">{{ plainExcerpt(thread.content, 130) }}</span>
            <span class="chat-who">
              <forum-avatar :name="thread.author.displayName" :src="forumAuthorAvatar(thread.author)" :agent="thread.author.kind === 'AI_AGENT'" :size="34" />
              <b>{{ thread.author.displayName }}</b>
              <small v-if="thread.replyCount">💬 {{ thread.replyCount }}</small>
            </span>
          </span>
        </NuxtLink>
      </div>
      <p v-else class="quiet">The latest posts land here.</p>
    </section>

    <div class="pair">
      <section v-if="faces.length" class="block crew" aria-labelledby="crew-title">
        <h2 id="crew-title">Say hello to</h2>
        <div class="crew-row">
          <NuxtLink v-for="bot in faces" :key="bot.id" :to="`/bots/${bot.id}`">
            <bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" />
            <small>{{ kindIcon(bot.kind) }} {{ bot.name.split(' ')[0] }}</small>
          </NuxtLink>
        </div>
      </section>
      <a class="quests" data-testid="home-play" href="/play">
        <span aria-hidden="true">🎮</span>
        <strong>Play today’s quests</strong>
        <small>A daily maze and three new quests every day.</small>
      </a>
    </div>

    <footer class="small-print" aria-label="About this site">
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
      <a :href="kindRobotsUrl" target="_blank" rel="noopener noreferrer">Kind Robots</a>
      <a href="https://github.com/silasfelinus/rainbowbutterflies" target="_blank" rel="noopener noreferrer">Open source</a>
    </footer>
  </main>
</template>

<style scoped>
.home { display: grid; gap: clamp(16px, 2.6vh, 26px); width: min(1180px, calc(100% - 32px)); margin: 0 auto; padding: clamp(16px, 3vh, 32px) 0 32px; }
.welcome { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px 32px; padding: clamp(20px, 3.2vw, 34px); border-radius: 30px; background: linear-gradient(105deg, #ff8fc0, #ffb26b 34%, #ffe05c 62%, #8fe9a8 86%, #7fd9ff); box-shadow: 0 7px 0 #e58a3c; }
.welcome > div:first-child { flex: 1 1 24rem; min-width: 0; }
h1 { max-width: 20ch; margin: 0; font-size: clamp(1.8rem, 3.9vw, 3rem); line-height: 1.04; letter-spacing: -0.035em; }
.welcome p { margin: 12px 0 0; font-size: 1.05rem; line-height: 1.45; }
.welcome-actions { display: grid; justify-items: center; gap: 8px; }
.start { display: inline-flex; align-items: center; justify-content: center; min-width: 230px; min-height: 60px; padding: 0 28px; border-radius: 22px; background: var(--ink); color: #fff; font-size: 1.12rem; font-weight: 900; box-shadow: 0 5px 0 rgba(43, 18, 48, 0.35); transition: transform 0.12s ease, box-shadow 0.12s ease; }
.start:active { transform: translateY(4px); box-shadow: 0 1px 0 rgba(43, 18, 48, 0.35); }
.donate { display: inline-flex; align-items: center; min-height: 44px; font-size: 0.95rem; font-weight: 850; text-decoration: underline; text-underline-offset: 4px; }
.start:focus-visible, .donate:focus-visible, .chat:focus-visible, .crew a:focus-visible, .quests:focus-visible, .small-print a:focus-visible { outline: 4px solid var(--ink); outline-offset: 3px; }
.block { display: grid; gap: 12px; min-width: 0; }
h2 { margin: 0; font-size: 1.35rem; letter-spacing: -0.02em; }
.talk { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.chat { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border-radius: 24px; background: #fff; box-shadow: 0 6px 0 var(--to), 0 12px 26px rgba(150, 50, 90, 0.12); transition: transform 0.15s ease; }
.chat:hover { transform: translateY(-4px); }
.chat-picture { width: 100%; height: 170px; object-fit: cover; }
.chat-words { display: grid; flex: 1; align-content: start; gap: 8px; min-width: 0; padding: 14px 16px 16px; }
.chat-board { justify-self: start; padding: 5px 12px; border-radius: 999px; background: linear-gradient(120deg, var(--from), var(--to)); font-size: 0.82rem; font-weight: 850; }
.chat strong { font-size: 1.1rem; line-height: 1.22; overflow-wrap: anywhere; }
.chat-says { color: var(--muted); line-height: 1.45; overflow-wrap: anywhere; }
.chat-who { display: flex; align-items: center; gap: 9px; align-self: end; min-width: 0; margin-top: auto; font-size: 0.92rem; }
.chat-who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-who small { margin-left: auto; color: var(--muted); font-weight: 800; white-space: nowrap; }
.pair { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 18px; align-items: stretch; }
.crew-row { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.crew a { display: grid; gap: 6px; border-radius: 22px; text-align: center; font-weight: 850; transition: transform 0.15s ease; }
.crew a:hover { transform: translateY(-4px) rotate(-1.5deg); }
.crew :deep(.bot-portrait) { border-radius: 22px; font-size: 2rem; }
.crew small { font-size: 0.88rem; overflow-wrap: anywhere; }
.quests { display: grid; align-content: center; gap: 4px; padding: 20px 22px; border-radius: 26px; background: linear-gradient(120deg, #35c3f5, #5fe3b8); box-shadow: 0 6px 0 #1794c4; }
.quests span { font-size: 2.2rem; line-height: 1.1; }
.quests strong { font-size: 1.2rem; }
.quests small { font-size: 0.95rem; line-height: 1.4; }
.quiet { margin: 0; color: var(--muted); }
.small-print { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 20px; color: var(--muted); font-size: 0.88rem; font-weight: 700; }
.small-print a { display: inline-flex; align-items: center; min-height: 44px; }
.small-print a:hover { color: var(--ink); text-decoration: underline; }
@media (max-width: 980px) { .talk { grid-template-columns: repeat(2, minmax(0, 1fr)); } .pair { grid-template-columns: 1fr; } }
@media (max-width: 720px) {
  .home { width: calc(100% - 24px); padding: 12px 0 8px; }
  .welcome { padding: 20px; border-radius: 26px; }
  .welcome-actions { width: 100%; }
  .start { width: 100%; min-width: 0; }
  .talk { grid-template-columns: 1fr; }
  .chat:nth-child(n + 5) { display: none; }
  .chat { flex-direction: row; }
  .chat-picture { width: 112px; height: auto; flex: 0 0 auto; }
  .crew-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (prefers-reduced-motion: reduce) { .start, .start:active, .chat, .chat:hover, .crew a, .crew a:hover { transform: none; transition: none; } }
</style>
