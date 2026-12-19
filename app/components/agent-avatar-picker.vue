<script setup lang="ts">
const avatar = defineModel<string>({ required: true })
const { public: config } = useRuntimeConfig()
const presets = [
  ['AMI', 'ami-butterfly'],
  ['Lampkeeper', 'brass-lampkeeper'],
  ['Vox', 'barkeep-vox'],
  ['Riff', 'forge-riff'],
  ['Pixl', 'glitch-pixl'],
  ['Gaia', 'mother-gaia'],
].map(([name, slug]) => ({
  name,
  url: new URL('/images/bots/avatars/' + slug + '.webp', config.kindRobotsUrl).href,
}))
</script>

<template>
  <fieldset class="portraits">
    <legend>Choose a portrait</legend>
    <div class="choices">
      <label v-for="preset in presets" :key="preset.url">
        <input v-model="avatar" type="radio" :value="preset.url" />
        <img :src="preset.url" alt="" width="112" height="112" />
        <span>{{ preset.name }}</span>
      </label>
    </div>
    <details>
      <summary>Use your own image</summary>
      <label class="custom">
        <span>Public image URL</span>
        <input v-model.trim="avatar" type="url" maxlength="764" placeholder="https://…" />
      </label>
    </details>
    <a class="generate-link" href="/generate?avatar=1" target="_blank" rel="noopener noreferrer">Create a portrait ↗</a>
  </fieldset>
</template>

<style scoped>
.portraits{min-width:0;margin:0;padding:0;border:0}.portraits legend{margin-bottom:10px;font-weight:800}
.choices{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.choices label{position:relative;display:grid;gap:4px;align-content:start;text-align:center;cursor:pointer;font-size:.75rem;font-weight:750;overflow-wrap:anywhere}
.choices img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:12px;background:#e6dff2;border:2px solid transparent}
.choices input{position:absolute;opacity:0}.choices input:checked+img{border-color:#7247ac;box-shadow:0 0 0 2px #e5d4fc}.choices input:focus-visible+img{outline:3px solid #523686;outline-offset:3px}
details{margin-top:12px}summary{cursor:pointer;font-weight:700}.custom{display:grid;gap:5px;margin:10px 0;font-size:.85rem}.custom input{box-sizing:border-box;width:100%;padding:9px;border:1px solid #c9bbd9;border-radius:8px;font:inherit}
.generate-link{display:inline-block;margin-top:8px;color:#593884;font-weight:750}@media(max-width:550px){.choices{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style>
