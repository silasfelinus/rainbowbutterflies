<script setup lang="ts">
type Spot = 'sticky-note' | 'wing' | 'lantern' | 'envelope'
type ClueGroup = { title: string; clues: { phrase: string; hint: string; href: string }[] }

const props = defineProps<{ spot: Spot }>()
const emit = defineEmits<{ opened: [spot: Spot]; try: [phrase: string] }>()
const labels = {
  'sticky-note': ['📝', 'Psst… there’s a secret vibe trail.', 'Lift the sticky note'],
  wing: ['🦋', 'Something’s tucked under this wing.', 'Peek under the wing'],
  lantern: ['🏮', 'A little light for the curious.', 'Light the lantern'],
  envelope: ['💌', 'One last envelope, just for you.', 'Open the envelope'],
}
const expanded = ref(false)
const group = ref<ClueGroup | null>(null)
const loading = ref(false)
const error = ref(false)
async function load() {
  if (group.value || loading.value) return
  loading.value = true
  error.value = false
  try {
    const result = await $fetch<{ success: boolean; data: ClueGroup }>(`/api/mission/secret-vibes/clues/${props.spot}`)
    if (!result.success || !result.data.clues.length) throw new Error('No clues')
    const valid = result.data.clues.filter(clue => /^\/malaria\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clue.href.split('?')[0] ?? '') && clue.href.split('?').length === 2 && clue.href.endsWith('?clue=' + props.spot))
    if (!valid.length) throw new Error('No playable clues')
    group.value = { title: result.data.title, clues: valid }
    emit('opened', props.spot)
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}
function toggle() {
  expanded.value = !expanded.value
  if (expanded.value) void load()
}
</script>

<template>
  <aside :id="`clue-${spot}`" class="clue-spot" :class="spot">
    <button class="clue-cover" type="button" :aria-expanded="expanded" :aria-controls="`clues-${spot}`" @click="toggle">
      <span class="clue-art" aria-hidden="true">{{ labels[spot][0] }}</span>
      <span><strong>{{ labels[spot][1] }}</strong><small>{{ labels[spot][2] }}</small></span>
    </button>
    <div v-show="expanded" :id="`clues-${spot}`" class="clue-reveal">
      <p v-if="loading" role="status">Unfolding the clues…</p>
      <template v-else-if="error">
        <p role="status">The clues didn’t load.</p>
        <button type="button" class="try" @click="load">Try again</button>
      </template>
      <template v-else-if="group">
        <h2>{{ group.title }}</h2>
        <p>Open a hidden vibe, or try its phrase in the idea box.</p>
        <ul>
          <li v-for="clue in group.clues" :key="clue.phrase">
            <NuxtLink class="open-vibe" :to="clue.href" :aria-label="`Open vibe: ${clue.phrase}`">Open vibe</NuxtLink>
            <button type="button" class="try" @click="emit('try', clue.phrase)">Try “{{ clue.phrase }}”</button>
            <span>{{ clue.hint }}</span>
          </li>
        </ul>
      </template>
    </div>
  </aside>
</template>

<style scoped>
.clue-spot{--paper:#f1e9ff;--shadow:#8b77a8;margin:17px 0;color:#30234c;scroll-margin:1rem}
.clue-spot.sticky-note{--paper:#ffe778;--shadow:#b39434}
.clue-spot.lantern{--paper:#ffdbbd;--shadow:#b67d52}
.clue-spot.envelope{--paper:#ffe1ef;--shadow:#b67896}
.clue-cover{display:flex;align-items:center;gap:14px;position:relative;min-height:64px;max-width:100%;padding:10px 28px 10px 15px;background:var(--paper);color:inherit;border:1px solid var(--shadow);border-radius:14px;font:inherit;text-align:left;cursor:pointer;box-shadow:2px 4px 0 var(--shadow)}
.sticky-note .clue-cover{border-radius:2px 2px 14px 2px;padding:14px 30px 14px 15px}
.sticky-note .clue-cover::after{content:'';position:absolute;right:0;bottom:0;border:10px solid transparent;border-right-color:#fff2b4;border-bottom-color:#fff2b4;pointer-events:none}
.clue-art{display:grid;place-items:center;width:44px;height:44px;flex:none;border-radius:50%;background:#fff8;font-size:1.65rem}
.clue-cover strong,.clue-cover small{display:block}
.clue-cover small{margin-top:2px;text-decoration:underline;text-underline-offset:3px}
.clue-reveal{margin-top:9px;max-width:50rem;border:1px solid var(--shadow);border-radius:13px;background:#fffaf0;padding:15px}
.clue-reveal h2,.clue-reveal p{margin:0 0 8px}.clue-reveal h2{font-size:1.1rem}
ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}li{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap}
.open-vibe{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;background:#483078;color:#fff;border-radius:10px;font-weight:800;text-decoration:none}
.try{min-height:44px;padding:5px 12px;border:1px solid #5f4d87;border-radius:10px;background:#fff;color:#372462;font:inherit;font-weight:700;text-align:left;cursor:pointer;overflow-wrap:anywhere}
a:focus-visible,button:focus-visible{outline:3px solid #3b2473;outline-offset:3px}
</style>