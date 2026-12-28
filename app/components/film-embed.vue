<script setup lang="ts">
import { computed, ref } from 'vue'
import { privateFilmSrc } from '~~/utils/collectiveContract'

// With `room` set it is a film of that private film board, which only plays
// with your own sign-in and has no page of its own.
const props = defineProps<{ id: number; title: string; room?: string; hasWide?: boolean }>()

const config = useRuntimeConfig()
const src = computed(() => (part: 'video' | 'poster') =>
  props.room ? privateFilmSrc(props.room, props.id, part) : `${config.public.kindRobotsUrl}/api/v1/fifteen-seconds/${props.id}/${part}`,
)
const gone = ref(false)
</script>

<template>
  <figure class="film-embed">
    <video
      v-if="!gone"
      :src="src('video')"
      :poster="src('poster')"
      :aria-label="title"
      controls
      playsinline
      preload="none"
      width="1080"
      height="1920"
      @error="gone = true"
    />
    <p v-else>This film isn’t showing right now.</p>
    <div v-if="room" class="save">
      <a :href="`${src('video')}?download=1`">⬇️ Save</a>
      <a v-if="hasWide" :href="`${src('video')}?shape=wide&download=1`">🖥️ Save wide</a>
    </div>
    <a v-else :href="`/fifteen-seconds/${id}`">🎬 Open the film page</a>
  </figure>
</template>

<style scoped>
.film-embed{display:grid;justify-items:start;gap:12px;margin:18px 0 0}
video{width:min(100%,300px);height:auto;aspect-ratio:9/16;border:6px solid var(--accent);border-radius:28px;background:var(--ink);object-fit:cover}
p{margin:0;font-weight:750}
.save{display:flex;flex-wrap:wrap;gap:10px}
a{display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:16px;background:var(--ink);color:#fff;font-weight:900}
a:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
</style>
