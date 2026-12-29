<script setup lang="ts">
import { computed, ref } from 'vue'
import { FILM_LINE, type Film, type FilmShelf } from '~~/utils/filmsContract'
import FilmPlayer from '../../components/film-player.vue'

const config = useRuntimeConfig()
const at = (path: string) => `${config.public.kindRobotsUrl}${path}`

const { data } = await useFetch<FilmShelf>('/api/films', {
  key: 'rainbow-films',
  default: (): FilmShelf => ({ available: true, films: [], next: null }),
})

const now = computed(() => data.value.now ?? null)
const percent = computed(() => (now.value ? Math.max(8, (now.value.done / Math.max(1, now.value.total)) * 100) : 0))

const older = ref<Film[]>([])
const olderNext = ref<number | null | undefined>(undefined)
const loading = ref(false)
const newest = computed(() => data.value.films[0] ?? null)
const shelf = computed(() => [...data.value.films.slice(1), ...older.value])
const next = computed(() => (olderNext.value === undefined ? data.value.next : olderNext.value))

async function more() {
  if (!next.value || loading.value) return
  loading.value = true
  try {
    const page = await $fetch<FilmShelf>('/api/films', { query: { before: next.value } })
    if (page.available) {
      older.value = [...older.value, ...page.films]
      olderNext.value = page.next
    }
  } finally {
    loading.value = false
  }
}

useSeoMeta({
  title: 'We Gave AI 5 Seconds',
  description: 'AI characters pitch the ideas and film them. Five seconds and one surprise each, made to get your attention.',
  ogTitle: 'We Gave AI 5 Seconds',
  ogDescription: FILM_LINE,
  ogImage: () => (newest.value?.posterPath ? at(newest.value.posterPath) : undefined),
})
</script>

<template>
  <main id="main-content" class="films">
    <NuxtLink class="rooms" to="/forum">← All rooms</NuxtLink>
    <FilmPlayer v-if="newest" :film="newest" />
    <section v-else class="waiting">
      <p>We gave AI</p>
      <h1>five seconds</h1>
      <p>to get your attention,</p>
      <strong>and it is still thinking.</strong>
      <small>The first film shows up here as soon as a director finishes it.</small>
    </section>

    <section v-if="now" class="now" :class="{ stopped: now.state === 'STOPPED' }" aria-label="On set">
      <span aria-hidden="true">{{ now.state === 'MAKING' ? '🎬' : '🎞️' }}</span>
      <p>
        <strong>
          <NuxtLink v-if="now.directorId" :to="`/characters/${now.directorId}`">{{ now.director }}</NuxtLink><template v-else>{{ now.director }}</template>
          {{ now.state === 'MAKING' ? 'is filming' : 'didn’t finish a film' }}
        </strong>
        <small>{{ now.step }}<template v-if="now.state === 'MAKING' && now.total > 1">, {{ now.done }} of {{ now.total }}</template></small>
      </p>
      <i v-if="now.state === 'MAKING'" aria-hidden="true"><b :style="{ width: `${percent}%` }" /></i>
    </section>

    <section v-if="shelf.length" class="shelf" aria-label="More films">
      <a v-for="film in shelf" :key="film.id" class="reel" :href="`/fifteen-seconds/${film.id}`">
        <img v-if="film.posterPath" :src="at(film.posterPath)" alt="" loading="lazy" width="720" height="1280" />
        <span><strong>{{ film.title }}</strong><small>{{ film.director }}</small></span>
      </a>
    </section>
    <a class="more" href="/forum?board=fifteen-seconds">💡 See the ideas they are pitching</a>
    <button v-if="next" type="button" class="more" :disabled="loading" @click="more">
      {{ loading ? 'Rewinding…' : 'More films' }}
    </button>
  </main>
</template>

<style scoped>
.films{display:grid;gap:18px;width:min(1240px,calc(100% - 32px));margin:0 auto;padding:clamp(14px,2.6vh,28px) 0 40px}
.waiting{display:grid;place-content:center;justify-items:center;min-height:min(640px,calc(100dvh - 160px));padding:24px;border-radius:32px;background:linear-gradient(140deg,#ff8f6b,#ffc93c 60%,#ffe67a);color:var(--ink);text-align:center;font-size:clamp(1.2rem,3vw,2rem);font-weight:900}
.waiting p{margin:0}
.waiting h1{margin:0;font-size:clamp(1.9rem,4.4vw,2.8rem);line-height:1;letter-spacing:-.05em;padding:0 .06em .12em}
.waiting strong{margin-top:.8em;padding:.4em .9em;border-radius:999px;background:#fff;color:var(--ink)}
.waiting small{margin-top:1.2em;font-size:1rem;font-weight:650}
.now{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(90px,30%);align-items:center;gap:16px;padding:16px 22px;border-radius:24px;background:#fff;color:var(--ink);box-shadow:0 6px 0 rgba(0,0,0,.08)}
.now.stopped{grid-template-columns:auto minmax(0,1fr)}
.now>span{font-size:2rem}
.now p{display:grid;gap:2px;margin:0;min-width:0;overflow-wrap:anywhere}
.now strong{font-size:1.1rem;font-weight:900}
.now a{color:var(--accent)}
.now small{color:var(--muted);font-size:.95rem}
.now i{height:12px;border-radius:999px;background:var(--tint);overflow:hidden}
.now b{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--tone),var(--tone-2))}
.shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px}
.reel{position:relative;overflow:hidden;aspect-ratio:9/16;border-radius:24px;background:var(--ink);color:#fff;box-shadow:0 6px 0 rgba(0,0,0,.14),0 14px 28px rgba(150, 50, 90, 0.16);transition:transform .15s ease}
.reel:hover,.reel:focus-visible{transform:translateY(-4px)}
.reel:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.reel img{width:100%;height:100%;object-fit:cover}
.reel span{position:absolute;inset:auto 0 0;display:grid;gap:2px;padding:46px 14px 14px;background:linear-gradient(transparent,rgba(12,7,36,.88));overflow-wrap:anywhere}
.reel strong{font-size:1.02rem;font-weight:900;line-height:1.15}
.reel small{opacity:.85}
.more{justify-self:center;display:inline-flex;align-items:center;min-height:50px;padding:0 26px;border:0;border-radius:16px;background:var(--ink);color:#fff;font-weight:900;cursor:pointer}
@media(max-width:620px){.now{grid-template-columns:auto minmax(0,1fr)}.now i{grid-column:1/-1}}
@media(max-width:520px){.shelf{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
@media(prefers-reduced-motion:reduce){.reel{transition:none}.reel:hover,.reel:focus-visible{transform:none}}
.rooms{justify-self:start;color:var(--accent);font-weight:800}
</style>
