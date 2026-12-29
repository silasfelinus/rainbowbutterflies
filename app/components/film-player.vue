<script setup lang="ts">
import { computed, ref } from 'vue'
import { filmCredit, filmLine, type Film } from '~~/utils/filmsContract'

const props = defineProps<{ film: Film }>()

const config = useRuntimeConfig()
const at = (path: string) => `${config.public.kindRobotsUrl}${path}`
const save = (path: string) => `${at(path)}${path.includes('?') ? '&' : '?'}download=1`

const copied = ref(false)
const pageUrl = computed(() => `${config.public.siteUrl}/fifteen-seconds/${props.film.id}`)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(pageUrl.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <section class="theatre" :aria-label="film.title">
    <p class="line">{{ filmLine(film) }}</p>
    <div class="phone">
      <video
        :key="film.id"
        :src="at(film.videoPath)"
        :poster="film.posterPath ? at(film.posterPath) : undefined"
        controls
        playsinline
        preload="none"
        width="1080"
        height="1920"
      />
    </div>
    <div class="words">
      <h1>{{ film.title }}</h1>
      <p v-if="film.logline" class="logline">{{ film.logline }}</p>
      <p class="credit"><span class="made">🤖 Made by AI</span> {{ filmCredit(film) }}</p>
      <div class="buttons">
        <a class="big" :href="save(film.videoPath)">⬇️ Save for phones</a>
        <a v-if="film.widePath" :href="save(film.widePath)">🖥️ Save wide</a>
        <button type="button" @click="copyLink">{{ copied ? '✅ Copied' : '🔗 Copy link' }}</button>
        <a v-if="film.threadUrl" :href="film.threadUrl">💬 Talk about it</a>
        <a v-if="film.ideaUrl" :href="film.ideaUrl">💡 See the idea</a>
      </div>
      <slot />
    </div>
  </section>
</template>

<style scoped>
.theatre{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);grid-template-rows:auto auto;column-gap:clamp(20px,4vw,52px);padding:clamp(16px,3vw,34px);border-radius:32px;background:radial-gradient(circle at 12% 10%,rgba(255,107,139,.5),transparent 20rem),radial-gradient(circle at 95% 20%,rgba(63,182,255,.45),transparent 22rem),radial-gradient(circle at 60% 110%,rgba(185,139,255,.5),transparent 24rem),#160f3d;color:#fff;box-shadow:0 22px 50px rgba(43,29,107,.3)}
.phone{grid-area:1/1/3/2;align-self:center;overflow:hidden;width:100%;max-height:calc(100dvh - 120px);aspect-ratio:9/16;margin:0 auto;border:8px solid #fff;border-radius:38px;background:#0b0724;box-shadow:0 20px 50px rgba(0,0,0,.45)}
video{display:block;width:100%;height:100%;object-fit:cover;background:#0b0724}
.words{grid-area:2/2/3/3;min-width:0}
.line{grid-area:1/2/2/3;align-self:end;margin:0;max-width:26ch;font-size:clamp(1rem,1.7vw,1.3rem);font-weight:850;line-height:1.3;opacity:.85}
h1{margin:12px 0 0;font-size:clamp(2.1rem,5.4vw,4.4rem);line-height:1;letter-spacing:-.04em;overflow-wrap:anywhere;background:linear-gradient(90deg,#ff8fa6,#ffb13d,#ffe14d,#3ddc97,#3fb6ff,#c9a5ff);-webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:.08em}
.logline{max-width:52ch;margin:12px 0 0;font-size:1.05rem;line-height:1.5}
.credit{margin:14px 0 0;font-weight:750;overflow-wrap:anywhere}
.made{display:inline-block;margin-right:6px;padding:4px 11px;border-radius:999px;background:rgba(255,255,255,.16);font-size:.82rem;font-weight:850}
.buttons{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.buttons a,.buttons button{display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border:0;border-radius:16px;background:rgba(255,255,255,.15);color:#fff;font-weight:850;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.buttons .big{background:#fff;color:#1b1448}
.buttons a:active,.buttons button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.25)}
.buttons a:focus-visible,.buttons button:focus-visible{outline:3px solid #ffe14d;outline-offset:3px}
@media(max-width:760px){.theatre{display:flex;flex-direction:column;gap:16px;padding:14px;border-radius:26px}.phone{width:min(100%,calc((100dvh - 290px)*.5625));border-width:5px;border-radius:28px}.line{align-self:center;max-width:30ch;padding:6px 6px 0;text-align:center}.words{padding:0 4px 8px}}
</style>
