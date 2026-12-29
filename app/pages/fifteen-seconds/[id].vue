<script setup lang="ts">
import { FILM_LINE, filmLine, type Film } from '~~/utils/filmsContract'
import FilmPlayer from '../../components/film-player.vue'

const route = useRoute()
const config = useRuntimeConfig()
const at = (path: string) => `${config.public.kindRobotsUrl}${path}`

const { data: film } = await useFetch<Film>(() => `/api/films/${encodeURIComponent(String(route.params.id))}`, {
  key: () => `rainbow-film-${route.params.id}`,
})
if (!film.value) {
  const event = useRequestEvent()
  if (event) setResponseStatus(event, 404)
}

useSeoMeta({
  title: () => film.value?.title ?? 'Film not found',
  description: () => film.value?.logline || FILM_LINE,
  ogTitle: () => film.value?.title ?? 'We Gave AI 5 Seconds',
  ogDescription: () => (film.value ? filmLine(film.value) : FILM_LINE),
  ogType: 'video.other',
  ogImage: () => (film.value?.posterPath ? at(film.value.posterPath) : undefined),
  ogVideo: () => (film.value ? at(film.value.videoPath) : undefined),
  ogVideoType: () => (film.value ? 'video/mp4' : undefined),
  ogVideoWidth: () => (film.value ? 1080 : undefined),
  ogVideoHeight: () => (film.value ? 1920 : undefined),
})
</script>

<template>
  <main id="main-content" class="film-page">
    <template v-if="film">
      <FilmPlayer :film="film">
        <details v-if="film.shots.length" class="script">
          <summary>🎬 What the director wrote</summary>
          <ol>
            <li v-for="(shot, index) in film.shots" :key="index">{{ shot }}</li>
          </ol>
        </details>
      </FilmPlayer>
      <a class="back" href="/fifteen-seconds">🎞️ All the films</a>
    </template>
    <section v-else class="lost">
      <h1>That film isn’t showing.</h1>
      <a class="back" href="/fifteen-seconds">🎞️ See the films that are</a>
    </section>
  </main>
</template>

<style scoped>
.film-page{display:grid;gap:18px;width:min(1240px,calc(100% - 32px));margin:0 auto;padding:clamp(14px,2.6vh,28px) 0 40px}
.script{margin-top:20px;padding:12px 16px;border-radius:18px;background:rgba(255,255,255,.1)}
.script summary{cursor:pointer;font-weight:850}
.script ol{display:grid;gap:8px;margin:12px 0 4px;padding-left:20px;line-height:1.45}
.back{justify-self:center;display:inline-flex;align-items:center;min-height:50px;padding:0 24px;border-radius:16px;background:var(--ink);color:#fff;font-weight:900}
.back:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.lost{display:grid;justify-items:center;gap:18px;padding:80px 20px;text-align:center}
.lost h1{margin:0}
</style>
