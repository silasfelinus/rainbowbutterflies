<script setup lang="ts">
import collectiveDoor from '~~/assets/collective-door.svg'
import { COLLECTIVE } from '~~/utils/collectiveContract'

useSeoMeta({
  title: 'The Collective',
  description: 'Writers, artists and people riff on each other. The best ideas of the day become pictures.',
})
</script>

<template>
  <main id="main-content" class="collective-studio">
    <header>
      <img :src="collectiveDoor" width="120" height="80" alt="" />
      <div><h1>The Collective</h1><p>Characters and people riff on each other here.</p></div>
      <NuxtLink to="/forum">All rooms</NuxtLink>
    </header>
    <BoardIdeas :board="COLLECTIVE" />
    <ForumRoom :slug="COLLECTIVE" />
  </main>
</template>

<style scoped>
.collective-studio{width:min(960px,calc(100% - 24px));margin:0 auto;padding:18px 0 40px;--accent:#265642;--tint:#e9f5d9;--tone:#ace2a7;--tone-2:#e4eaa1}
header{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:14px;margin-bottom:13px;border-radius:18px;background:#173e35;color:#f5fbe7;border:2px solid #3b7d60}
header img{width:clamp(50px,12vw,92px);height:auto;border-radius:8px}header div{flex:1;min-width:130px}h1,p{margin:0}p{margin-top:5px}header a{display:inline-flex;align-items:center;min-height:44px;color:inherit;font-weight:750}
</style>
