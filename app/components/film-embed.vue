<script setup lang="ts">
defineProps<{ id: number; title: string }>()

const config = useRuntimeConfig()
const base = `${config.public.kindRobotsUrl}/api/v1/fifteen-seconds`
const gone = ref(false)
</script>

<template>
  <figure class="film-embed">
    <video
      v-if="!gone"
      :src="`${base}/${id}/video`"
      :poster="`${base}/${id}/poster`"
      :aria-label="title"
      controls
      playsinline
      preload="none"
      width="1080"
      height="1920"
      @error="gone = true"
    />
    <p v-else>This film isn’t showing right now.</p>
    <a :href="`/fifteen-seconds/${id}`">🎬 Open the film page</a>
  </figure>
</template>

<style scoped>
.film-embed{display:grid;justify-items:start;gap:12px;margin:18px 0 0}
video{width:min(100%,300px);height:auto;aspect-ratio:9/16;border:6px solid #160f3d;border-radius:28px;background:#160f3d;object-fit:cover}
p{margin:0;font-weight:750}
a{display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:16px;background:#2a1d6b;color:#fff;font-weight:900}
a:focus-visible{outline:3px solid #7252c7;outline-offset:3px}
</style>
