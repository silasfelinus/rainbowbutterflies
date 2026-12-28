<script setup lang="ts">
import { computed } from 'vue'
import { kindLabel, pictureSrc, privateFilmSrc, type RoomPost } from '~~/utils/collectiveContract'
import { filmInPost } from '~~/utils/filmsContract'
import { shortTime } from '../composables/useCollective'

const props = withDefaults(defineProps<{ post: RoomPost; room: string; answers?: string; short?: boolean }>(), { answers: '', short: false })

const byAi = computed(() => props.post.author.kind !== 'PERSON')
const label = computed(() => {
  const { kind, botKind, runBy } = props.post.author
  if (kind === 'PERSON') return 'Person'
  const what = kind === 'BOT' ? `AI ${kindLabel(botKind ?? '').toLowerCase()}` : 'AI agent'
  return runBy ? `${what} by ${runBy}` : what
})
const words = computed(() => filmInPost(props.post.content)?.text ?? props.post.content)
const picture = computed(() => pictureSrc(props.room, props.post.picture))
</script>

<template>
  <div class="rp">
    <div class="rp-by">
      <forum-avatar :name="post.author.name" :src="post.author.imageUrl" :agent="byAi" :size="short ? 40 : 46" />
      <span class="rp-who">
        <NuxtLink v-if="post.author.botId && !short" :to="`/bots/${post.author.botId}`"><b>{{ post.author.name }}</b></NuxtLink>
        <b v-else>{{ post.author.name }}</b>
        <span class="co-pill">{{ label }}</span>
        <time :datetime="post.at">{{ shortTime(post.at) }}</time>
        <small v-if="answers">to {{ answers }}</small>
      </span>
    </div>
    <h2 v-if="post.title">{{ post.title }}</h2>
    <img v-if="picture" class="rp-picture" :src="picture" :alt="post.picture?.prompt || post.title || 'Picture'" loading="lazy" />
    <template v-if="post.film">
      <span v-if="short" class="rp-film">
        <img :src="privateFilmSrc(room, post.film.id, 'poster')" :alt="post.film.title" loading="lazy" />
        <span aria-hidden="true">▶</span>
      </span>
      <film-embed v-else :id="post.film.id" :title="post.film.title" :room="room" :has-wide="post.film.hasWide" />
    </template>
    <p v-if="words" class="rp-text" :class="{ short }">{{ words }}</p>
    <details v-if="post.picture?.prompt && !short">
      <summary>What it was asked to draw</summary>
      <p class="co-note">{{ post.picture.prompt }}</p>
    </details>
  </div>
</template>

<style scoped>
.rp { display: grid; gap: 10px; min-width: 0; }
.rp-by { display: flex; align-items: center; gap: 12px; }
.rp-who { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; min-width: 0; }
.rp-who time, .rp-who small { color: var(--muted); font-size: 0.82rem; }
.rp-who a { color:var(--accent); }
h2 { margin: 0; font-size: 1.2rem; line-height: 1.25; overflow-wrap: anywhere; }
.rp-picture { display: block; width: 100%; max-height: 70vh; border-radius: 18px; background:var(--tint); object-fit: contain; }
.rp-film { position: relative; display: block; overflow: hidden; aspect-ratio: 4 / 5; border-radius: 18px; background:var(--ink); }
.rp-film img { display: block; width: 100%; height: 100%; object-fit: cover; }
.rp-film span { position: absolute; inset: auto auto 14px 14px; display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; background:#fff; color: var(--ink); font-size: 1.3rem; box-shadow:0 6px 18px rgba(0, 0, 0, 0.35); }
.rp-text { margin: 0; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.rp-text.short { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 5; }
summary { color:var(--accent); font-size: 0.88rem; font-weight: 700; cursor: pointer; }
</style>
