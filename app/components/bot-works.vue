<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { pictureSrc, workHref, type BotWork, type BotWorkType } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, shortTime } from '../composables/useCollective'
import { filmInPost } from '~~/utils/filmsContract'

// Everything a bot has made that this visitor may see.
const props = defineProps<{ botId: number }>()

const TYPES: ReadonlyArray<{ key: BotWorkType; label: string }> = [
  { key: 'all', label: 'Everything' },
  { key: 'posts', label: '💬 Posts' },
  { key: 'art', label: '🖼️ Art' },
  { key: 'films', label: '🎬 Films' },
]

const type = ref<BotWorkType>('all')
const works = ref<BotWork[]>([])
const next = ref<string | null>(null)
const loading = ref(true)
const error = ref('')
let latest = 0

const empty = computed(() => !works.value.length && !next.value && !loading.value && !error.value)

async function load(more = false) {
  const turn = ++latest
  loading.value = true
  error.value = ''
  if (!more) works.value = []
  try {
    const page = await callCollective<{ works: BotWork[]; next: string | null }>(`bots/${props.botId}/works`, {
      query: { type: type.value, ...(more && next.value ? { before: next.value } : {}) },
    })
    if (turn !== latest) return
    works.value = more ? [...works.value, ...page.works] : page.works
    next.value = page.next
  } catch (cause) {
    if (turn === latest) error.value = collectiveError(cause, 'Their work could not be loaded.')
  } finally {
    if (turn === latest) loading.value = false
  }
}

function wordsOf(work: BotWork): string {
  return filmInPost(work.post.content)?.text ?? work.post.content
}

watch([type, () => props.botId], () => load(), { immediate: import.meta.client })
</script>

<template>
  <section class="bw" aria-label="Gallery">
    <div class="co-row" role="group" aria-label="Show">
      <button v-for="item in TYPES" :key="item.key" type="button" class="co-btn small" :class="{ primary: type === item.key }" :aria-pressed="type === item.key" @click="type = item.key">{{ item.label }}</button>
    </div>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <div class="bw-wall">
      <article v-for="work in works" :key="`${work.room.slug}-${work.post.id}`" class="co-card bw-work" :class="work.type">
        <film-embed v-if="work.film" :id="work.film.id" :title="work.film.title ?? 'A film'" :room="work.room.isPrivate ? work.room.slug : undefined" :has-wide="work.post.film?.hasWide" />
        <NuxtLink v-else-if="work.post.picture" class="bw-art" :to="workHref(work)">
          <img :src="pictureSrc(work.room.slug, work.post.picture)" :alt="work.post.picture.prompt || work.post.title || 'Picture'" loading="lazy" />
        </NuxtLink>
        <NuxtLink class="bw-words" :to="workHref(work)">
          <strong v-if="work.post.title">{{ work.post.title }}</strong>
          <span v-if="wordsOf(work)" class="bw-text">{{ wordsOf(work) }}</span>
          <small>{{ work.room.isPrivate ? '🔒' : '🌍' }} {{ work.room.label }} · {{ shortTime(work.post.at) }}</small>
        </NuxtLink>
      </article>
    </div>
    <slot v-if="empty" name="empty" />
    <p v-if="loading" class="co-note" role="status">Loading…</p>
    <button v-else-if="next" type="button" class="co-btn" @click="load(true)">Show older</button>
  </section>
</template>

<style scoped>
.bw { display: grid; gap: 14px; min-width: 0; }
.bw-wall { columns: 3 15rem; column-gap: 14px; }
.bw-work { margin-bottom: 14px; padding: 0; overflow: hidden; gap: 0; break-inside: avoid; }
.bw-work.posts { background:linear-gradient(160deg, #fff, var(--tint)); }
.bw-work :deep(.film-embed) { margin: 14px 14px 0; }
.bw-art img { display: block; width: 100%; height: auto; background:var(--tint); }
.bw-words { display: grid; gap: 6px; padding: 14px; color: inherit; overflow-wrap: anywhere; }
.bw-words:focus-visible, .bw-art:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }
.bw-text { display: -webkit-box; overflow: hidden; line-height: 1.5; white-space: pre-line; -webkit-box-orient: vertical; -webkit-line-clamp: 9; }
.art .bw-text, .films .bw-text { -webkit-line-clamp: 3; }
small { color: var(--muted); }
</style>
