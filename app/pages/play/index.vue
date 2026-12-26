<script setup lang="ts">
import { onMounted } from 'vue'
import { dailyGames, plannedGames } from '~/data/playGames'
import { arcadeCabinets } from '~/data/kindArcade'

const quests = useRainbowQuests()
onMounted(() => quests.load())

const earnedCount = computed(() => quests.badges.value.filter(row => row.earned).length)
const dailyDone = computed(() => quests.daily.value.filter(row => row.claimed).length)

useSeoMeta({
  title: 'Play',
  description: 'Daily quests, badges, a daily maze and the Kind Arcade. Play a little, learn a little, pass it on.',
})
</script>

<template>
  <main id="main-content" class="play">
    <header class="play-hero">
      <div>
        <p class="eyebrow">🎮 Play · new quests every day</p>
        <h1>Let’s play.</h1>
        <p class="lede">
          Quick games and friendly quests. Nothing here asks you to donate: just play, learn a little about malaria,
          and pass on whatever made you smile.
        </p>
      </div>
      <div class="hero-stats" aria-label="Your progress in this browser">
        <ClientOnly>
          <span class="stat"><b>{{ quests.stars.value }}</b> ✨ sparkles</span>
          <span class="stat"><b>{{ dailyDone }}/{{ quests.daily.value.length }}</b> daily quests</span>
          <span class="stat"><b>{{ earnedCount }}</b> badges</span>
          <template #fallback>
            <span class="stat"><b>0</b> ✨ sparkles</span>
          </template>
        </ClientOnly>
      </div>
    </header>

    <nav class="play-grid" aria-label="Things to play">
      <a class="play-tile" href="/play/quests" style="--from:#ff9f43;--to:#ffd23f">
        <span class="tile-icon" aria-hidden="true">📜</span>
        <strong>Quests</strong>
        <small>Three daily quests, three weekly ones and lifetime goals.</small>
        <ClientOnly>
          <em v-if="quests.readyToClaim.value" class="ready">{{ quests.readyToClaim.value }} ready to claim</em>
        </ClientOnly>
      </a>
      <a class="play-tile" href="/play/achievements" style="--from:#e86bff;--to:#ff8fd8">
        <span class="tile-icon" aria-hidden="true">🏅</span>
        <strong>Badges</strong>
        <small>Milestones you earn by playing, sharing and coming back.</small>
      </a>
      <a class="play-tile" href="/play/arcade" style="--from:#3fb6ff;--to:#8f6bff">
        <span class="tile-icon" aria-hidden="true">🕹️</span>
        <strong>Kind Arcade</strong>
        <small>{{ arcadeCabinets.length }} free cabinets on Kind Robots, mosquito-swatting ones first.</small>
      </a>
      <a class="play-tile" href="/fifteen-seconds" style="--from:#ff6b8b;--to:#ffb13d">
        <span class="tile-icon" aria-hidden="true">🎬</span>
        <strong>We Gave AI 15 Seconds</strong>
        <small>Bots pitch ideas, AI directors film them. Fifteen seconds each.</small>
      </a>
      <a
        v-for="game in dailyGames"
        :key="game.slug"
        class="play-tile"
        :href="game.href"
        :style="{ '--from': game.from, '--to': game.to }"
      >
        <span class="tile-icon" aria-hidden="true">{{ game.emoji }}</span>
        <strong>{{ game.title }}</strong>
        <small>{{ game.blurb }}</small>
      </a>
    </nav>

    <section class="coming" aria-labelledby="coming-title">
      <h2 id="coming-title">Coming to Rainbow next</h2>
      <p>Small daily games picked from the Kind Robots game pitches, chosen because they are quick, shareable and need no AI to run.</p>
      <ul>
        <li v-for="game in plannedGames" :key="game.slug">
          <span aria-hidden="true">{{ game.emoji }}</span>
          <span><strong>{{ game.title }}</strong> {{ game.blurb }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.play{width:min(1180px,calc(100% - 32px));margin:0 auto;padding:clamp(16px,3vh,34px) 0 40px}
.play-hero{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:18px;padding:clamp(20px,3.5vw,34px);border-radius:28px;background:radial-gradient(circle at 90% 0,rgba(255,210,63,.45),transparent 15rem),radial-gradient(circle at 0 100%,rgba(63,182,255,.4),transparent 16rem),linear-gradient(130deg,#2a1d6b,#4b2aa8);color:#fff;box-shadow:0 18px 40px rgba(43,29,107,.25)}
.eyebrow{margin:0 0 8px;font-size:.8rem;font-weight:850;opacity:.85}
h1{margin:0;font-size:clamp(2.4rem,7vw,4.4rem);line-height:.95;letter-spacing:-.04em}
.lede{max-width:560px;margin:12px 0 0;line-height:1.55;opacity:.92}
.hero-stats{display:flex;flex-wrap:wrap;gap:8px}
.stat{padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.14);font-size:.85rem;font-weight:800}
.stat b{color:#ffd23f;font-size:1.05rem}
.play-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;margin-top:18px}
.play-tile{position:relative;display:flex;flex-direction:column;gap:6px;min-height:168px;padding:18px;border-radius:24px;background:linear-gradient(140deg,var(--from),var(--to));color:#fff;box-shadow:0 6px 0 rgba(0,0,0,.12),0 14px 28px rgba(60,40,120,.14);transition:transform .15s ease}
.play-tile:hover,.play-tile:focus-visible{transform:translateY(-4px)}
.tile-icon{font-size:2.3rem;line-height:1}
.play-tile strong{font-size:1.2rem;font-weight:900}
.play-tile small{font-size:.86rem;line-height:1.4;opacity:.95}
.ready{position:absolute;top:14px;right:14px;padding:4px 10px;border-radius:999px;background:#fff;color:#c2410c;font-size:.75rem;font-style:normal;font-weight:900}
.coming{margin-top:22px;padding:20px;border-radius:24px;background:var(--panel);border:1px solid var(--line)}
.coming h2{margin:0;font-size:1.15rem}
.coming p{margin:6px 0 12px;color:var(--muted);font-size:.9rem}
.coming ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin:0;padding:0;list-style:none}
.coming li{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:16px;background:#fff;font-size:.86rem;line-height:1.4}
.coming li > span:first-child{font-size:1.5rem;line-height:1}
@media(prefers-reduced-motion:reduce){.play-tile{transition:none}.play-tile:hover,.play-tile:focus-visible{transform:none}}
@media(max-width:520px){.play-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.play-tile{min-height:140px;padding:13px}.tile-icon{font-size:1.9rem}.ready{position:static;align-self:flex-start}}
</style>
