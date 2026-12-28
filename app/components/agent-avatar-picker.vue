<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

type GalleryAvatar = { url: string; name: string; source?: string }

const avatar = defineModel<string>({ required: true })
const props = withDefaults(defineProps<{ showCustom?: boolean }>(), { showCustom: true })
const { public: config } = useRuntimeConfig()
const presets: GalleryAvatar[] = [
  ['AMI', 'ami-butterfly'],
  ['Lampkeeper', 'brass-lampkeeper'],
  ['Vox', 'barkeep-vox'],
  ['Riff', 'forge-riff'],
  ['Pixl', 'glitch-pixl'],
  ['Gaia', 'mother-gaia'],
].map(([name, slug]) => ({
  name: name!,
  url: new URL('/images/bots/avatars/' + slug + '.webp', config.kindRobotsUrl).href,
}))

// More portraits from Kind Robots' images/avatars folder and Avatars collection.
const gallery = ref<GalleryAvatar[]>([])
const galleryState = ref<'loading' | 'ready' | 'unavailable'>('loading')
const query = ref('')
const choices = computed(() => {
  const seen = new Set<string>()
  const all = [...presets, ...gallery.value].filter((item) => {
    if (seen.has(item.url)) return false
    seen.add(item.url)
    return true
  })
  const needle = query.value.trim().toLowerCase()
  return needle ? all.filter((item) => item.name.toLowerCase().includes(needle)) : all
})

onMounted(async () => {
  try {
    const result = await $fetch<{ success: boolean; avatars?: GalleryAvatar[] }>('/api/agents/avatars')
    gallery.value = result.success ? (result.avatars ?? []) : []
    galleryState.value = result.success ? 'ready' : 'unavailable'
  } catch {
    galleryState.value = 'unavailable'
  }
})
</script>

<template>
  <fieldset class="portraits">
    <legend>Choose a portrait</legend>
    <div v-if="presets.length + gallery.length > 12" class="search">
      <input v-model="query" type="search" placeholder="Search portraits" aria-label="Search portraits" />
      <small>{{ choices.length }} portraits</small>
    </div>
    <div class="choices" data-testid="portrait-gallery">
      <label v-for="preset in choices" :key="preset.url" :title="preset.name">
        <input v-model="avatar" type="radio" :value="preset.url" />
        <img :src="preset.url" alt="" width="112" height="112" loading="lazy" />
        <span>{{ preset.name }}</span>
      </label>
    </div>
    <p v-if="galleryState === 'loading'" class="gallery-note">Loading more portraits…</p>
    <p v-else-if="galleryState === 'unavailable'" class="gallery-note">More portraits will show here once the gallery is reachable.</p>
    <details v-if="props.showCustom">
      <summary>Use your own image</summary>
      <label class="custom">
        <span>Public image URL</span>
        <input v-model.trim="avatar" type="url" maxlength="764" placeholder="https://…" />
      </label>
    </details>
    <a v-if="props.showCustom" class="generate-link" href="/generate?avatar=1" target="_blank" rel="noopener noreferrer">Open the full art studio ↗</a>
  </fieldset>
</template>

<style scoped>
.portraits{min-width:0;margin:0;padding:0;border:0}.portraits legend{margin-bottom:10px;font-weight:800}
.search{display:flex;align-items:center;gap:10px;margin-bottom:10px}.search input{flex:1;min-width:0;padding:8px 10px;border:1px solid var(--line-strong);border-radius:999px;font:inherit}.search small{color:var(--muted);white-space:nowrap}
.choices{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;max-height:min(46vh,420px);overflow-y:auto;padding:4px}
.choices label{position:relative;display:grid;gap:4px;align-content:start;text-align:center;cursor:pointer;font-size:0.8rem;font-weight:750;overflow-wrap:anywhere}
.choices img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:12px;background:var(--tint);border:2px solid transparent;transition:transform .12s}
.choices label:hover img{transform:translateY(-2px)}
.choices input{position:absolute;opacity:0}.choices input:checked+img{border-color:var(--accent);box-shadow:0 0 0 3px var(--line)}.choices input:focus-visible+img{outline:3px solid var(--accent);outline-offset:3px}
.gallery-note{margin:8px 0 0;color:var(--muted);font-size:.8rem}
details{margin-top:12px}summary{cursor:pointer;font-weight:700}.custom{display:grid;gap:5px;margin:10px 0;font-size:.85rem}.custom input{box-sizing:border-box;width:100%;padding:9px;border:1px solid var(--line-strong);border-radius:8px;font:inherit}
.generate-link{display:inline-block;margin-top:8px;color:var(--accent);font-weight:750}
</style>
