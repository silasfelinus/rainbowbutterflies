<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { QuestProgress } from '~~/utils/quests/types'
import { formatResetIn } from '~/composables/useRainbowQuests'

const quests = useRainbowQuests()
const justClaimed = ref<string | null>(null)
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  quests.load()
  timer = setInterval(() => quests.tick(), 30_000)
})
onBeforeUnmount(() => clearInterval(timer))

// Where to go to work on each quest.
const questLinks: Record<string, string> = {
  'vibe-new': '/malaria',
  'vibes-tried': '/malaria',
  'pitch-vote': '/malaria',
  'pitch-share': '/malaria',
  'maze-solved': '/play/daily-maze',
  'arcade-open': '/play/arcade',
  'cabinets-tried': '/play/arcade',
  'forum-visit': '/forum',
  'community-visit': '/community',
  'create-visit': '/generate',
  'agents-visit': '/agents',
  'mission-visit': '/mission',
}

function linkFor(row: QuestProgress) {
  return questLinks[row.quest.metric] ?? null
}

function claim(row: QuestProgress) {
  const stars = quests.claim(row.quest.id)
  if (stars) {
    justClaimed.value = row.quest.id
    setTimeout(() => {
      if (justClaimed.value === row.quest.id) justClaimed.value = null
    }, 1600)
  }
}

const sections = computed(() => [
  { key: 'daily', title: 'Today', icon: '☀️', rows: quests.daily.value, reset: `New quests in ${formatResetIn(quests.resetIn.value.daily)}` },
  { key: 'weekly', title: 'This week', icon: '📅', rows: quests.weekly.value, reset: `New quests in ${formatResetIn(quests.resetIn.value.weekly)}` },
  { key: 'evergreen', title: 'Lifetime', icon: '🌳', rows: quests.evergreen.value, reset: 'Always here, finish each once' },
])

useSeoMeta({
  title: 'Quests',
  description: 'Daily, weekly and lifetime quests on Rainbow Butterflies. Play, learn and share; none of them ask you to donate.',
})
</script>

<template>
  <main id="main-content" class="quests">
    <header class="quests-hero">
      <a class="back" href="/play">← Play</a>
      <h1>Quest board.</h1>
      <p class="lede">Finish a quest, then claim it for sparkles. New daily quests at midnight Pacific, weekly ones on Monday.</p>
      <ClientOnly>
        <p class="sparkles"><b>{{ quests.stars.value }}</b> ✨ sparkles earned</p>
      </ClientOnly>
    </header>

    <ClientOnly>
      <section v-for="section in sections" :key="section.key" class="quest-section" :aria-labelledby="`${section.key}-title`">
        <div class="section-head">
          <h2 :id="`${section.key}-title`"><span aria-hidden="true">{{ section.icon }}</span> {{ section.title }}</h2>
          <small>{{ section.reset }}</small>
        </div>
        <ul class="quest-list">
          <li
            v-for="row in section.rows"
            :key="row.quest.id"
            class="quest-card"
            :class="{ done: row.complete, claimed: row.claimed, pop: justClaimed === row.quest.id }"
          >
            <div class="quest-copy">
              <strong>{{ row.quest.title }}</strong>
              <small>{{ row.quest.description }}</small>
              <div class="bar" role="progressbar" :aria-valuenow="row.progress" aria-valuemin="0" :aria-valuemax="row.quest.target" :aria-label="`${row.quest.title} progress`">
                <span :style="{ width: `${(row.progress / row.quest.target) * 100}%` }" />
              </div>
              <span class="count">{{ row.progress }} / {{ row.quest.target }}</span>
            </div>
            <div class="quest-action">
              <span class="reward">+{{ row.quest.stars }} ✨</span>
              <button v-if="row.complete && !row.claimed" type="button" class="claim" @click="claim(row)">Claim</button>
              <span v-else-if="row.claimed" class="claimed-tag">Claimed ✓</span>
              <a v-else-if="linkFor(row)" class="go" :href="linkFor(row)!">Go →</a>
            </div>
          </li>
        </ul>
      </section>
      <template #fallback>
        <p class="loading">Loading your quests…</p>
      </template>
    </ClientOnly>

    <p class="footnote">
      Quests and sparkles are saved in this browser only, so they stay private and work without an account.
      None of them ask for a donation; giving is always your own choice.
    </p>
  </main>
</template>

<style scoped>
.quests{width:min(920px,calc(100% - 32px));margin:0 auto;padding:clamp(16px,3vh,34px) 0 40px}
.quests-hero{padding:clamp(20px,3.5vw,32px);border-radius:28px;background:radial-gradient(circle at 92% 0,rgba(255,210,63,.5),transparent 14rem),linear-gradient(130deg,#c2410c,#ff9f43);color:#fff;box-shadow:0 18px 40px rgba(194,65,12,.25)}
.back{display:inline-block;margin-bottom:10px;font-size:.85rem;font-weight:850;opacity:.9}
h1{margin:0;font-size:clamp(2.2rem,6vw,3.6rem);line-height:.95;letter-spacing:-.03em}
.lede{max-width:560px;margin:10px 0 0;line-height:1.5;opacity:.95}
.sparkles{display:inline-block;margin:14px 0 0;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.18);font-weight:800}
.sparkles b{font-size:1.15rem;color:#fff6c2}
.quest-section{margin-top:20px}
.section-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.section-head h2{margin:0;font-size:1.25rem}
.section-head small{color:var(--muted);font-weight:700}
.quest-list{display:grid;gap:10px;margin:0;padding:0;list-style:none}
.quest-card{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;border-radius:20px;background:#fff;border:2px solid var(--line);box-shadow:0 4px 0 rgba(60,40,120,.06)}
.quest-card.done{border-color:#3ddc97;background:linear-gradient(120deg,#f0fff8,#fff)}
.quest-card.claimed{opacity:.7}
.quest-card.pop{animation:pop .5s ease}
.quest-copy{display:grid;gap:4px;min-width:0;flex:1}
.quest-copy strong{font-size:1rem}
.quest-copy small{color:var(--muted);line-height:1.4}
.bar{height:10px;margin-top:4px;border-radius:999px;background:#eef0f8;overflow:hidden}
.bar span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#ff9f43,#ffd23f,#3ddc97);transition:width .4s ease}
.count{font-size:.78rem;font-weight:800;color:var(--muted)}
.quest-action{display:grid;justify-items:end;gap:6px;flex:none}
.reward{font-size:.85rem;font-weight:900;color:#c2410c}
.claim,.go{display:inline-flex;align-items:center;justify-content:center;min-height:40px;min-width:84px;padding:0 16px;border:0;border-radius:999px;font-weight:900;cursor:pointer}
.claim{background:linear-gradient(90deg,#3ddc97,#2fb37f);color:#fff;box-shadow:0 4px 0 #1f8a5f}
.claim:active{transform:translateY(3px);box-shadow:0 1px 0 #1f8a5f}
.go{background:#f1edff;color:#4b2aa8}
.claimed-tag{font-size:.85rem;font-weight:900;color:#1f8a5f}
.loading{margin:24px 0;color:var(--muted)}
.footnote{margin:24px 0 0;color:#6f6a88;font-size:.8rem;line-height:1.6;text-align:center}
@keyframes pop{0%{transform:scale(1)}40%{transform:scale(1.04)}100%{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){.quest-card.pop{animation:none}.bar span{transition:none}}
@media(max-width:520px){.quest-card{align-items:flex-start;padding:12px}.claim,.go{min-width:70px;padding:0 12px}}
</style>
