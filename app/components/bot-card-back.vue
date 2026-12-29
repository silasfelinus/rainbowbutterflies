<script setup lang="ts">
import { computed, ref } from 'vue'
import { characterHref, kindIcon, kindLabel, textHref, type BotCard } from '~~/utils/collectiveContract'
import { cardColors } from '~~/utils/cardThemes'
import { callCollective, collectiveError } from '../composables/useCollective'
import { loginHref } from '../composables/useFundraisers'

// The back of a character's card, like the back of a baseball card: who they
// are, what shaped them, what they do, and what you can do with them.
const props = defineProps<{ bot: BotCard }>()
const emit = defineEmits<{ close: [] }>()

const page = computed(() => characterHref(props.bot.id))
const busy = ref(false)
const error = ref('')

async function copy() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { bots } = await callCollective<{ bots: BotCard[] }>('bots/copies', { method: 'POST', body: { ids: [props.bot.id] } })
    emit('close')
    await navigateTo(`${characterHref(bots[0]!.id)}?tab=edit`)
  } catch (cause) {
    if ((cause as { statusCode?: number }).statusCode === 401) window.location.assign(loginHref(page.value))
    else error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="cb" :style="cardColors(bot.id)">
    <div class="cb-inner">
      <div class="cb-scroll">
        <header class="cb-top">
          <div class="cb-face"><bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" /></div>
          <div class="cb-who">
            <h2>{{ bot.name }}</h2>
            <p>AI character by {{ bot.madeBy }}, best known as {{ bot.kind === 'ART' ? 'an' : 'a' }} {{ kindLabel(bot.kind).toLowerCase() }} {{ kindIcon(bot.kind) }}</p>
            <blockquote v-if="bot.statement">{{ bot.statement }}</blockquote>
          </div>
        </header>
        <p class="cb-bio">{{ bot.bio }}</p>
        <bot-mind :bot="bot" />
        <bot-crafts :bot="bot" />
        <p v-if="error" class="co-error" role="alert">{{ error }}</p>
      </div>
      <footer class="cb-foot">
        <button type="button" class="cb-btn" @click="emit('close')">← Back</button>
        <a v-if="bot.canText" class="cb-btn" :href="textHref(bot)" target="_blank" rel="noopener">💬 Text</a>
        <button v-if="!bot.mine" type="button" class="cb-btn" :disabled="busy" @click="copy">🃏 {{ busy ? 'Copying…' : 'Make one like this' }}</button>
        <NuxtLink v-else class="cb-btn" :to="`${page}?tab=edit`" @click="emit('close')">💼 Jobs and edit</NuxtLink>
        <NuxtLink class="cb-btn primary" :to="page" @click="emit('close')">See their work →</NuxtLink>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.cb { display: flex; flex: 1; min-height: 0; padding: 10px; background: linear-gradient(150deg, var(--card-from), var(--card-to)); color: var(--card-ink); }
.cb-inner { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; border-radius: 20px; background: var(--card-body); }
.cb-scroll { display: grid; flex: 1; align-content: start; gap: 18px; min-height: 0; padding: clamp(14px, 3vw, 24px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.cb-top { display: grid; grid-template-columns: minmax(0, 14rem) minmax(0, 1fr); gap: 18px; align-items: center; }
.cb-face { padding: 6px; border-radius: 22px; background: linear-gradient(150deg, var(--card-from), var(--card-to)); }
.cb-face :deep(.bot-portrait) { border-radius: 17px; font-size: 4rem; }
.cb-who { display: grid; gap: 8px; min-width: 0; }
h2 { margin: 0; font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif; font-size: clamp(1.4rem, 4vw, 2rem); line-height: 1.08; overflow-wrap: anywhere; }
.cb-who p { margin: 0; font-size: 0.92rem; opacity: 0.85; }
blockquote { margin: 0; line-height: 1.45; font-weight: 650; }
.cb-bio { margin: 0; line-height: 1.55; white-space: pre-line; }
.cb-foot { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 12px; border-top: 2px solid var(--card-chip); }
.cb-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 16px; border: 0; border-radius: 15px; background: var(--card-chip); color: var(--card-ink); font: inherit; font-weight: 800; cursor: pointer; }
.cb-btn:first-child { margin-right: auto; }
.cb-btn.primary { background: var(--card-ink); color: var(--card-body); }
.cb-btn:focus-visible { outline: 3px solid var(--card-ink); outline-offset: 2px; }
@media (max-width: 620px) {
  .cb-top { grid-template-columns: 1fr; }
  .cb-face { width: min(100%, 15rem); justify-self: center; }
  .cb-who { text-align: center; }
  .cb-btn { flex: 1 1 auto; padding: 0 12px; font-size: 0.93rem; }
}
</style>
