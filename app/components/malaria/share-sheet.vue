<script setup lang="ts">
import { computed, ref } from 'vue'
import { useNuxtApp } from '#imports'
import { malariaShareLinks } from '~/data/malariaVibes'
import { pitchShareUrl } from '~~/utils/missionMetricsContract'

const props = defineProps<{ url: string; text: string; title?: string; pitch?: string }>()
const emit = defineEmits<{ close: [] }>()

const copied = ref(false)
const canNativeShare = ref(false)
if (import.meta.client) canNativeShare.value = typeof navigator.share === 'function'

const nuxtApp = useNuxtApp()
const quests = useRainbowQuests()

function urlFor(channel: string) {
  return props.pitch ? pitchShareUrl(props.url, channel) : props.url
}

const copyUrl = computed(() => urlFor('copy'))
const links = computed(() => malariaShareLinks(props.url, props.text, urlFor))

// Counts which share button was used for this pitch. Nothing about the
// visitor or the person they share with is sent.
function track(channel: string) {
  if (props.pitch) nuxtApp.$missionPitchEvent?.('pitch_share', props.pitch, channel)
  quests.record('pitch-share')
}

async function copyLink() {
  track('copy')
  try {
    await navigator.clipboard.writeText(copyUrl.value)
  } catch {
    const field = document.createElement('textarea')
    field.value = copyUrl.value
    document.body.appendChild(field)
    field.select()
    document.execCommand('copy')
    field.remove()
  }
  copied.value = true
  setTimeout(() => (copied.value = false), 2200)
}

async function nativeShare() {
  try {
    await navigator.share({ title: props.title ?? props.text, text: props.text, url: urlFor('device') })
    track('device')
  } catch {
    // The visitor closed the share sheet; nothing to do.
  }
}
</script>

<template>
  <div class="share-backdrop" role="presentation" @click.self="emit('close')">
    <section class="share-sheet" role="dialog" aria-modal="true" aria-labelledby="share-title" @keydown.esc="emit('close')">
      <header>
        <h2 id="share-title">Send this vibe to someone</h2>
        <button type="button" class="close" aria-label="Close sharing" @click="emit('close')">✕</button>
      </header>
      <div class="link-row">
        <input :value="copyUrl" readonly aria-label="Link to this vibe" @focus="($event.target as HTMLInputElement).select()" />
        <button type="button" class="copy" data-testid="malaria-copy-link" @click="copyLink">{{ copied ? 'Copied!' : 'Copy link' }}</button>
      </div>
      <button v-if="canNativeShare" type="button" class="native" @click="nativeShare">Share from this device…</button>
      <nav class="targets" aria-label="Share on">
        <a
          v-for="link in links"
          :key="link.id"
          :class="['target', `target-${link.id}`]"
          :href="link.href"
          target="_blank"
          rel="noopener noreferrer"
          @click="track(link.id)"
        >{{ link.label }}</a>
      </nav>
      <p class="fine">Each link opens that site's own share page. Nothing is posted until you post it.<template v-if="pitch"> We count which button you used for this vibe, and nothing about you.</template></p>
    </section>
  </div>
</template>

<style scoped>
.share-backdrop{position:fixed;inset:0;z-index:1000;display:grid;place-items:end center;padding:16px;background:rgba(10,8,25,.55);backdrop-filter:blur(4px)}
.share-sheet{width:min(460px,100%);max-height:calc(100dvh - 32px);overflow:auto;padding:20px;border-radius:24px;background:#fff;color:#2a2440;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.35)}
@media(min-width:720px){.share-backdrop{place-items:center}}
header{display:flex;align-items:center;justify-content:space-between;gap:12px}
h2{margin:0;font-size:1.1rem;font-weight:900}
.close{width:36px;height:36px;border:0;border-radius:50%;background:#f1edf8;color:#5b4a8f;font-size:1rem;cursor:pointer}
.link-row{display:flex;gap:8px;margin-top:14px}
.link-row input{flex:1;min-width:0;padding:10px 12px;border:1px solid #ddd5ee;border-radius:12px;font:inherit;font-size:.85rem;color:#4a4266;background:#faf8ff}
.copy,.native{border:0;border-radius:12px;padding:10px 14px;font:inherit;font-weight:850;cursor:pointer}
.copy{background:linear-gradient(135deg,#7663c4,#b763ad);color:#fff;white-space:nowrap}
.native{width:100%;margin-top:10px;background:#f1edf8;color:#4b3b84}
.targets{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-top:14px}
.target{display:block;padding:10px;border-radius:12px;background:#f6f3fc;color:#3e3270;font-weight:800;font-size:.85rem;text-align:center;text-decoration:none}
.target:hover,.target:focus-visible{background:#e9e2fa}
.fine{margin:14px 0 0;color:#8a84a0;font-size:.72rem;line-height:1.5}
</style>
