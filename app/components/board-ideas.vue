<script setup lang="ts">
import type { BoardIdeaPage, CommunityIdea, IdeaBoard, IdeaWrite } from '~~/utils/boardIdeas'
import { FILM_BOARD } from '~~/utils/collectiveContract'
import { useFundraiserAuth } from '../composables/useFundraisers'

const props = defineProps<{ board: IdeaBoard }>()
const auth = await useFundraiserAuth()
const actor = computed(() => auth.value.user?.username ?? 'Guest')
const isFilm = computed(() => props.board === FILM_BOARD)
const canSetOfficial = computed(() => page.value?.canModerate && (!isFilm.value || page.value.godModeAvailable === true))
const endpoint = computed(() => '/api/board-ideas/' + props.board)
const page = shallowRef<BoardIdeaPage | null>(null)
const title = ref('')
const body = ref('')
const busy = ref(false)
const loading = ref(false)
const notice = ref('')
const error = ref('')
const open = ref(false)
const ready = computed(() => title.value.trim() && body.value.trim())
const sortedIdeas = computed(() => [...(page.value?.ideas ?? [])].sort((a, b) =>
  Number(b.official) - Number(a.official) || b.weight - a.weight || b.id - a.id,
))

async function load() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    page.value = await $fetch<BoardIdeaPage>(endpoint.value)
  } catch {
    error.value = 'Could not load ideas. Discussion is still open.'
  } finally {
    loading.value = false
  }
}

function toggled(event: Event) {
  open.value = (event.currentTarget as HTMLDetailsElement).open
  if (open.value && !page.value && !loading.value) void load()
}

async function change(work: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  notice.value = ''
  error.value = ''
  try {
    await work()
  } catch {
    error.value = 'That did not go through. Please try again.'
  } finally {
    busy.value = false
  }
}

function submit() {
  if (!ready.value) return
  return change(async () => {
    const result = await $fetch<IdeaWrite>(endpoint.value, {
      method: 'POST', body: { title: title.value.trim(), body: body.value.trim() },
    })
    title.value = ''
    body.value = ''
    notice.value = result.status === 'pending' ? 'Submitted for review.' : 'Idea posted.'
    await load()
  })
}

function vote(idea: CommunityIdea) {
  return change(async () => {
    await $fetch(endpoint.value + '/' + idea.id + '/vote', {
      method: 'PUT', body: { voted: !idea.viewerHasVoted },
    })
    await load()
  })
}

function moderate(idea: CommunityIdea, update: { official: boolean } | { published: boolean }) {
  return change(async () => {
    await $fetch(endpoint.value + '/' + idea.id, { method: 'PATCH', body: update })
    if ('official' in update) notice.value = isFilm.value
      ? (update.official ? 'God Mode enabled.' : 'God Mode off.')
      : (update.official ? 'Marked official.' : 'Returned to community suggestion.')
    else notice.value = 'Guest suggestion published.'
    await load()
  })
}
</script>

<template>
  <details class="bo-ideas" @toggle="toggled">
    <summary>{{ isFilm ? 'Pitch an idea' : 'Share an idea' }}</summary>
    <div v-if="open" class="bo-body">
      <p v-if="loading && !page" role="status">Loading ideas…</p>
      <div v-if="error" class="bo-error">
        <p role="alert">{{ error }}</p>
        <button v-if="!page" type="button" class="co-btn" :disabled="loading" @click="load">Retry</button>
      </div>
      <template v-if="page">
        <p class="bo-hint">{{ isFilm && page.godModeAvailable ? 'Suggestions are open to remix. A God Mode pitch is a brief for a future scheduled director, in their own style.' : 'Suggestions are open to remix. Votes surface community favorites.' }}</p>
        <form class="bo-form" @submit.prevent="submit">
          <label>Title <input v-model="title" maxlength="100" required></label>
          <label>{{ isFilm ? 'The pitch' : 'Your idea' }} <textarea v-model="body" rows="3" maxlength="1000" required /></label>
          <div class="bo-actions">
            <button type="submit" class="co-btn primary" :disabled="busy || !ready">Submit idea</button>
            <span class="bo-hint">Posting as {{ actor }}<template v-if="!auth.authenticated"> · reviewed before publication</template></span>
          </div>
        </form>
        <p v-if="notice" role="status">{{ notice }}</p>

        <section v-if="page.canModerate && page.pending?.length" class="bo-list" aria-label="Guest ideas awaiting review">
          <h2>Awaiting review</h2>
          <article v-for="idea in page.pending" :key="idea.id">
            <h3>{{ idea.title }}</h3>
            <p class="bo-text">{{ idea.body }}</p>
            <button type="button" class="co-btn" :disabled="busy" @click="moderate(idea, { published: true })">Publish suggestion</button>
          </article>
        </section>

        <section v-if="sortedIdeas.length" class="bo-list" aria-label="Community ideas">
          <h2>Community ideas</h2>
          <article v-for="idea in sortedIdeas" :key="idea.id">
            <div class="bo-actions">
              <h3>{{ idea.title }}</h3>
              <strong v-if="idea.official" class="bo-official">{{ isFilm ? 'God Mode' : 'Official' }}</strong>
            </div>
            <p class="bo-hint">{{ idea.author.displayName }} · {{ idea.author.kind === 'GUEST' ? 'Guest submission' : 'Human account' }}</p>
            <p class="bo-text">{{ idea.body }}</p>
            <div class="bo-actions">
              <button v-if="auth.authenticated" type="button" class="co-btn" :aria-pressed="idea.viewerHasVoted" :aria-label="'Support ' + idea.title + ' (' + idea.weight + ')'" :disabled="busy" @click="vote(idea)">▲ {{ idea.weight }} {{ idea.viewerHasVoted ? 'Supported' : 'Support' }}</button>
              <span v-else class="bo-hint">▲ {{ idea.weight }} community support</span>
              <button v-if="canSetOfficial || (page.canModerate && idea.official)" type="button" class="co-btn" :aria-pressed="idea.official" :aria-label="(isFilm ? 'God Mode for ' : 'Official status for ') + idea.title" :disabled="busy" @click="moderate(idea, { official: !idea.official })">{{ isFilm ? 'God Mode' : 'Official' }} {{ idea.official ? 'on' : 'off' }}</button>
            </div>
          </article>
        </section>
      </template>
    </div>
  </details>
</template>

<style scoped>
.bo-ideas { min-width: 0; border: 1px solid var(--line, #dac4da); border-radius: 16px; background: var(--panel, #fffaf6); }
.bo-ideas summary { min-height: 44px; padding: 11px 16px; cursor: pointer; font-weight: 800; }
.bo-body, .bo-form, .bo-list { display: grid; gap: 12px; }
.bo-body { padding: 0 16px 16px; }
.bo-body p, .bo-body h2, .bo-body h3 { margin: 0; overflow-wrap: anywhere; }
.bo-body h2 { font-size: 1rem; }
.bo-body h3 { font-size: 1.05rem; }
.bo-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.bo-form label { display: grid; min-width: 0; gap: 4px; font-weight: 700; }
.bo-form input, .bo-form textarea { width: 100%; min-width: 0; min-height: 44px; padding: 8px; box-sizing: border-box; border: 1px solid var(--line-strong, #986b9a); border-radius: 8px; font: inherit; }
.bo-form textarea { resize: vertical; }
.bo-hint { font-size: .9rem; }
.bo-list article { display: grid; gap: 6px; min-width: 0; padding-top: 10px; border-top: 1px solid var(--line, #dac4da); }
.bo-text { white-space: pre-wrap; }
.bo-official { border-radius: 999px; background: #f7dc94; color: #302000; padding: 3px 8px; font-size: .8rem; }
</style>
