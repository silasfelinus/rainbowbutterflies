<script setup lang="ts">
import { ref } from 'vue'
import type { SecretVibeTile } from '~~/utils/secretVibeSpec'
import { PITCH_IDEA_MAX_LENGTH } from '~~/utils/missionPitchIdeaContract'

type IdeaResult =
  | { result: 'found'; firstFind: boolean; tile: SecretVibeTile }
  | { result: 'exists'; slug: string; name: string; emoji: string }
  | { result: 'thanks' }

const emit = defineEmits<{ found: [tile: SecretVibeTile] }>()
const text = ref('')
const ideaInput = ref<HTMLInputElement | null>(null)
function tryPhrase(phrase: string) {
  text.value = phrase
  ideaInput.value?.focus()
}
defineExpose({ tryPhrase })
const sending = ref(false)
const error = ref('')
const answer = ref<IdeaResult | null>(null)

async function send() {
  if (sending.value) return
  error.value = ''
  answer.value = null
  sending.value = true
  try {
    const response = await $fetch<{ success: boolean; data: IdeaResult }>('/api/mission/pitch-ideas', {
      method: 'POST',
      body: { text: text.value },
    })
    answer.value = response.data
    if (response.data.result === 'found') emit('found', response.data.tile)
    if (response.data.result !== 'exists') text.value = ''
  } catch (failure) {
    const message = (failure as { data?: { message?: string } })?.data?.message
    error.value = message || 'That did not go through. Please try again.'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="idea-box" aria-labelledby="idea-title">
    <h2 id="idea-title">💡 Pitch us a vibe</h2>
    <p class="idea-lede">
      What style should we tell the malaria story in next? A genre, a mood, a format, a character.
      One word is plenty. Some ideas might be closer than you think.
    </p>
    <form class="idea-form" @submit.prevent="send">
      <label class="sr-only" for="idea-text">Your vibe idea</label>
      <input
        id="idea-text"
        ref="ideaInput"
        v-model="text"
        type="text"
        :maxlength="PITCH_IDEA_MAX_LENGTH"
        placeholder="Try a style, like “nature show” or something nobody has thought of"
        autocomplete="off"
        required
      />
      <button type="submit" :disabled="sending || !text.trim()">{{ sending ? 'Sending…' : 'Send idea' }}</button>
    </form>
    <div class="idea-answer" aria-live="polite">
      <p v-if="error" class="idea-error">{{ error }}</p>
      <div v-else-if="answer?.result === 'found'" class="idea-found">
        <p class="idea-found-title">🗝️ You found a hidden vibe!</p>
        <p>
          <template v-if="answer.firstFind">Nobody had found it before you. It is now open for everyone.</template>
          <template v-else>Someone found this one before you, and now you know the way in too.</template>
        </p>
        <a class="idea-go" :href="`/malaria/${answer.tile.slug}`">Open {{ answer.tile.emoji }} {{ answer.tile.name }} →</a>
      </div>
      <p v-else-if="answer?.result === 'exists'">
        Great minds: that one already exists.
        <a :href="`/malaria/${answer.slug}`">Try {{ answer.emoji }} {{ answer.name }} →</a>
      </p>
      <p v-else-if="answer?.result === 'thanks'">Thanks! A human reads every idea, and the good ones may become a new vibe.</p>
    </div>
    <p class="idea-fine">We keep the words you send and nothing about you. Please leave out names, links and contact details.</p>
  </section>
</template>

<style scoped>
.idea-box{margin-top:18px;padding:clamp(18px,3vw,28px);border-radius:24px;background:linear-gradient(135deg,#fff6d6,#ffe3ef);color:#2a1d6b;box-shadow:0 10px 26px rgba(43,29,107,.12)}
h2{margin:0;font-size:1.35rem;font-weight:900}
.idea-lede{max-width:64ch;margin:8px 0 14px;line-height:1.55}
.idea-form{display:flex;flex-wrap:wrap;gap:10px}
input{flex:1 1 260px;min-height:48px;padding:0 16px;border:2px solid #b9a8ff;border-radius:999px;background:#fff;color:#2a1d6b;font:inherit;font-size:1rem}
input:focus-visible{outline:3px solid #7663c4;outline-offset:2px}
button{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#4b2aa8;color:#fff;font:inherit;font-weight:900;cursor:pointer}
button:disabled{opacity:.55;cursor:default}
.idea-answer{min-height:1.5em;margin-top:12px;line-height:1.55}
.idea-answer p{margin:0}
.idea-answer a{color:#4b2aa8;font-weight:900}
.idea-error{color:#a3123a;font-weight:700}
.idea-found{padding:14px 16px;border-radius:18px;background:#2a1d6b;color:#fff;animation:found-pop .5s ease both}
.idea-found-title{font-size:1.15rem;font-weight:900}
.idea-found p+p{margin-top:6px}
.idea-go{display:inline-flex;align-items:center;min-height:44px;margin-top:10px;padding:0 18px;border-radius:999px;background:#ffd23f;color:#2a1d6b!important;text-decoration:none}
.idea-fine{margin:12px 0 0;font-size:.75rem;opacity:.75}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@keyframes found-pop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.idea-found{animation:none}}
</style>
