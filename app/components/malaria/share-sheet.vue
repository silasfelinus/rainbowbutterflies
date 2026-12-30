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

// The label remains visible and is also the accessible name. Paths are decorative.
const targetIcons: Readonly<Record<string, string>> = {
  bluesky: 'M12 12c-1.2-2.4-4.5-6.3-7.2-8C2.5 2.6 2 3.8 2 5.1c0 4 1.4 6 4.6 6.7C3.3 12 3 14 4.2 16.3 5.9 19.7 9 18.3 12 14c3 4.3 6.1 5.7 7.8 2.3 1.2-2.3.9-4.3-2.4-4.5C20.6 11.1 22 9.1 22 5.1c0-1.3-.5-2.5-2.8-1.1-2.7 1.7-6 5.6-7.2 8Z',
  x: 'M3 3h4.1l5.8 7.6L19.5 3H22l-8 9.3L21 21h-4.1l-6.3-8L3.7 21H1.2l8.2-9.5L3 3Zm3.2 1.8L17.9 19h1L7.2 4.8h-1Z',
  facebook: 'M14 22v-9h3l.5-3.5H14V7.4c0-1 .3-1.7 1.8-1.7H18V2.6a23 23 0 0 0-2.8-.2c-3 0-5 1.8-5 5v2.1H7V13h3.2v9H14Z',
  reddit: 'M21.3 11a2 2 0 0 0-3.2-1.5 12 12 0 0 0-5.5-1.7l.9-3.5 3 .7a1.6 1.6 0 1 0 .4-1.2l-3.8-.9a.7.7 0 0 0-.9.5l-1.1 4.4a12 12 0 0 0-5.3 1.7 2 2 0 1 0-2.5 3.2l-.1.8c0 3.1 3.9 5.6 8.8 5.6s8.8-2.5 8.8-5.6c0-.3 0-.5-.1-.8.4-.4.6-.9.6-1.7ZM8 12.4a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm7.6 3.5c-1.6 1.6-5.4 1.6-7 0l.7-.7c1.2 1.2 4.4 1.2 5.6 0l.7.7Zm.3-1.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z',
  whatsapp: 'M12 2a10 10 0 0 0-8.7 15l-1 4.7 4.8-1a10 10 0 1 0 4.9-18.7Zm0 1.8a8.2 8.2 0 1 1-4.4 15.1l-.3-.2-2.7.6.6-2.6-.2-.4A8.2 8.2 0 0 1 12 3.8Zm-3 3.8c-.7 0-1.5 1-1.5 2.1 0 2.5 3.9 6.7 6.8 6.7 1 0 2-.8 2-1.5 0-.4-2.2-1.4-2.5-1.4-.4 0-.7 1-1.1 1-.9 0-3.3-2.4-3.3-3.2 0-.3.7-.8.7-1.2 0-.2-.7-2.5-1.1-2.5Z',
  linkedin: 'M4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM2.4 9h3.2v12H2.4V9ZM8 9h3.1v1.6h.1c.4-.8 1.5-1.9 3.2-1.9 3.4 0 4.1 2.2 4.1 5V21h-3.2v-6.4c0-1.5 0-3-2-3s-2.1 1.6-2.1 3V21H8V9Z',
  email: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 3v9h16V8l-8 6L4 8Zm2-1 6 4.5L18 7H6Z',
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
        >
          <span class="target-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path :d="targetIcons[link.id]" fill="currentColor" fill-rule="evenodd" /></svg></span>
          {{ link.label }}
        </a>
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
.target{display:flex;align-items:center;gap:8px;min-height:48px;padding:7px 9px;border-radius:12px;background:#f6f3fc;color:#3e3270;font-weight:800;font-size:.85rem;text-align:center;text-decoration:none}
.target-icon{display:grid;place-items:center;flex:none;inline-size:30px;block-size:30px;border-radius:9px;color:#fff;background:var(--target-color,#594483)}
.target-icon svg{inline-size:17px;block-size:17px}
.target-bluesky{--target-color:#086aad}.target-x{--target-color:#232333}
.target-facebook{--target-color:#2457ad}.target-reddit{--target-color:#b73513}
.target-whatsapp{--target-color:#176b47}.target-linkedin{--target-color:#035981}
.target:hover,.target:focus-visible{background:#e9e2fa}
.fine{margin:14px 0 0;color:#8a84a0;font-size:.72rem;line-height:1.5}
</style>
