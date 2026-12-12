<script setup lang="ts">
import { onMounted } from 'vue'
import { arcadeCabinets, arcadeCabinetUrl, arcadeHallUrl, type ArcadeCabinet } from '~/data/kindArcade'

const config = useRuntimeConfig()
const kindRobotsUrl = config.public.kindRobotsUrl as string
const hallUrl = arcadeHallUrl(kindRobotsUrl)

const quests = useRainbowQuests()
onMounted(() => quests.load())

const missionCabinets = arcadeCabinets.filter(cabinet => cabinet.mission)
const otherCabinets = arcadeCabinets.filter(cabinet => !cabinet.mission)

// Opening a cabinet counts toward the arcade quests. It is counted here, when
// the link is pressed, because the game itself runs on Kind Robots.
function opened(cabinet: ArcadeCabinet) {
  quests.record('arcade-open')
  quests.recordFirstTime('cabinets-tried', `cabinet:${cabinet.slug}`)
}

useSeoMeta({
  title: 'Kind Arcade',
  description: `Free arcade games from Kind Robots: ${arcadeCabinets.length} cabinets, starting with the ones about mosquitoes, nets and butterflies.`,
})
</script>

<template>
  <main id="main-content" class="arcade">
    <header class="arcade-hero">
      <a class="back" href="/play">← Play</a>
      <p class="eyebrow">🕹️ Kind Arcade · {{ arcadeCabinets.length }} free cabinets</p>
      <h1>Insert kindness.</h1>
      <p class="lede">
        The Kind Arcade lives on Kind Robots, our sister site. Same account, no coins, no ads.
        Cabinets open in a new tab, so your quests here keep counting.
      </p>
      <a class="hall" :href="hallUrl" target="_blank" rel="noopener noreferrer">Walk into the whole arcade ↗</a>
    </header>

    <section aria-labelledby="mission-title">
      <h2 id="mission-title" class="row-title">🦟 Swat mosquitoes, deliver nets</h2>
      <ul class="cabinet-grid">
        <li v-for="cabinet in missionCabinets" :key="cabinet.slug">
          <a
            class="cabinet featured"
            :href="arcadeCabinetUrl(kindRobotsUrl, cabinet)"
            target="_blank"
            rel="noopener noreferrer"
            :style="{ '--from': cabinet.from, '--to': cabinet.to }"
            @click="opened(cabinet)"
          >
            <span class="screen" aria-hidden="true">{{ cabinet.emoji }}</span>
            <strong>{{ cabinet.title }}</strong>
            <small>{{ cabinet.blurb }}</small>
            <b>Play ↗</b>
          </a>
        </li>
      </ul>
    </section>

    <section aria-labelledby="all-title">
      <h2 id="all-title" class="row-title">🎮 Everything else in the hall</h2>
      <ul class="cabinet-grid compact">
        <li v-for="cabinet in otherCabinets" :key="cabinet.slug">
          <a
            class="cabinet"
            :href="arcadeCabinetUrl(kindRobotsUrl, cabinet)"
            target="_blank"
            rel="noopener noreferrer"
            :style="{ '--from': cabinet.from, '--to': cabinet.to }"
            @click="opened(cabinet)"
          >
            <span class="screen" aria-hidden="true">{{ cabinet.emoji }}</span>
            <strong>{{ cabinet.title }}</strong>
            <small>{{ cabinet.blurb }}</small>
          </a>
        </li>
      </ul>
    </section>

    <p class="footnote">
      Scores and saves stay on Kind Robots. Opening a cabinet from here counts for the arcade quests on the
      <a href="/play/quests">quest board</a>.
    </p>
  </main>
</template>

<style scoped>
.arcade{width:min(1180px,calc(100% - 32px));margin:0 auto;padding:clamp(16px,3vh,34px) 0 40px}
.arcade-hero{padding:clamp(20px,3.5vw,34px);border-radius:28px;background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 2px,transparent 2px 4px),radial-gradient(circle at 90% 0,rgba(255,107,213,.5),transparent 15rem),radial-gradient(circle at 0 100%,rgba(63,182,255,.45),transparent 16rem),linear-gradient(130deg,#120b33,#2a1d6b);color:#fff;box-shadow:0 18px 40px rgba(18,11,51,.35)}
.back{display:inline-block;margin-bottom:10px;font-size:.85rem;font-weight:850;opacity:.9}
.eyebrow{margin:0 0 6px;font-size:.8rem;font-weight:850;opacity:.85}
h1{margin:0;font-size:clamp(2.2rem,6vw,3.8rem);line-height:.95;letter-spacing:-.03em;text-shadow:0 0 18px rgba(255,107,213,.6)}
.lede{max-width:600px;margin:10px 0 0;line-height:1.5;opacity:.92}
.hall{display:inline-flex;align-items:center;min-height:46px;margin-top:16px;padding:0 20px;border-radius:999px;background:linear-gradient(90deg,#ffd23f,#ff9f43);color:#2a1d6b;font-weight:900;box-shadow:0 5px 0 #c96d14}
.hall:active{transform:translateY(3px);box-shadow:0 2px 0 #c96d14}
.row-title{margin:24px 0 10px;font-size:1.2rem}
.cabinet-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:0;padding:0;list-style:none}
.cabinet-grid.compact{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.cabinet{display:flex;flex-direction:column;gap:6px;height:100%;padding:14px;border-radius:22px;background:#1b1448;color:#fff;border:3px solid transparent;background-image:linear-gradient(#1b1448,#1b1448),linear-gradient(140deg,var(--from),var(--to));background-origin:border-box;background-clip:padding-box,border-box;box-shadow:0 8px 20px rgba(18,11,51,.22);transition:transform .15s ease}
.cabinet:hover,.cabinet:focus-visible{transform:translateY(-4px)}
.screen{display:grid;place-items:center;height:86px;border-radius:14px;background:linear-gradient(140deg,var(--from),var(--to));font-size:2.6rem;box-shadow:inset 0 0 22px rgba(0,0,0,.25)}
.compact .screen{height:64px;font-size:2rem}
.cabinet strong{font-size:1rem}
.cabinet small{font-size:.82rem;line-height:1.4;opacity:.85}
.cabinet b{margin-top:auto;color:#ffd23f;font-size:.9rem}
.featured .screen{height:110px;font-size:3.2rem}
.footnote{margin:24px 0 0;color:#6f6a88;font-size:.8rem;line-height:1.6;text-align:center}
.footnote a{text-decoration:underline}
@media(prefers-reduced-motion:reduce){.cabinet{transition:none}.cabinet:hover,.cabinet:focus-visible{transform:none}}
@media(max-width:520px){.cabinet-grid,.cabinet-grid.compact{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.featured .screen{height:80px;font-size:2.4rem}}
</style>
