<script setup lang="ts">
import { onMounted } from 'vue'

const quests = useRainbowQuests()
onMounted(() => quests.load())

const earned = computed(() => quests.badges.value.filter(row => row.earned).length)

useSeoMeta({
  title: 'Badges',
  description: 'Rainbow Butterflies badges: milestones for playing, sharing the Against Malaria pitch and coming back.',
})
</script>

<template>
  <main id="main-content" class="badges">
    <header class="badges-hero">
      <a class="back" href="/play">← Play</a>
      <h1>Badge case.</h1>
      <p class="lede">Badges are lifetime milestones. They fill in by themselves as you play, share and finish quests.</p>
      <ClientOnly>
        <p class="tally"><b>{{ earned }}</b> of {{ quests.badges.value.length }} earned</p>
      </ClientOnly>
    </header>

    <ClientOnly>
      <ul class="badge-grid">
        <li
          v-for="row in quests.badges.value"
          :key="row.badge.id"
          class="badge"
          :class="{ earned: row.earned }"
        >
          <span class="medal" aria-hidden="true">{{ row.badge.icon }}</span>
          <strong>{{ row.badge.title }}</strong>
          <small>{{ row.badge.detail }}</small>
          <span v-if="row.earned" class="when">Earned {{ quests.earnedOn.value[row.badge.id] ?? '' }}</span>
          <span v-else class="when">{{ row.progress }} / {{ row.badge.target }}</span>
        </li>
      </ul>
      <template #fallback>
        <p class="loading">Opening the badge case…</p>
      </template>
    </ClientOnly>

    <p class="footnote">
      Badges are kept in this browser. Want more? The <a href="/play/quests">quest board</a> has new quests every day.
    </p>
  </main>
</template>

<style scoped>
.badges{width:min(1080px,calc(100% - 32px));margin:0 auto;padding:clamp(16px,3vh,34px) 0 40px}
.badges-hero{padding:clamp(20px,3.5vw,32px);border-radius:28px;background:radial-gradient(circle at 92% 0,rgba(255,210,63,.45),transparent 14rem),linear-gradient(130deg,#a21caf,#e86bff);color:#fff;box-shadow:0 18px 40px rgba(162,28,175,.25)}
.back{display:inline-block;margin-bottom:10px;font-size:.85rem;font-weight:850;opacity:.9}
h1{margin:0;font-size:clamp(2.2rem,6vw,3.6rem);line-height:.95;letter-spacing:-.03em}
.lede{max-width:560px;margin:10px 0 0;line-height:1.5;opacity:.95}
.tally{display:inline-block;margin:14px 0 0;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.18);font-weight:800}
.tally b{font-size:1.15rem;color:#fff6c2}
.badge-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin:20px 0 0;padding:0;list-style:none}
.badge{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 14px;border-radius:22px;background:#fff;border:2px dashed var(--line);text-align:center}
.medal{display:grid;place-items:center;width:72px;height:72px;border-radius:50%;background:#eef0f8;font-size:2.2rem;filter:grayscale(1);opacity:.45}
.badge strong{font-size:1rem}
.badge small{color:var(--muted);font-size:.82rem;line-height:1.4}
.when{margin-top:auto;font-size:.76rem;font-weight:800;color:var(--muted)}
.badge.earned{border-style:solid;border-color:#ffd23f;background:linear-gradient(160deg,#fffbe6,#fff)}
.badge.earned .medal{background:radial-gradient(circle,#fff6c2,#ffd23f);filter:none;opacity:1;box-shadow:0 6px 16px rgba(255,170,0,.35);animation:shine 3s ease-in-out infinite}
.badge.earned .when{color:#a16207}
.loading{margin:24px 0;color:var(--muted)}
.footnote{margin:24px 0 0;color:#6f6a88;font-size:.8rem;line-height:1.6;text-align:center}
.footnote a{text-decoration:underline}
@keyframes shine{0%,100%{transform:rotate(0)}50%{transform:rotate(-6deg) scale(1.04)}}
@media(prefers-reduced-motion:reduce){.badge.earned .medal{animation:none}}
@media(max-width:520px){.badge-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.medal{width:58px;height:58px;font-size:1.8rem}}
</style>
