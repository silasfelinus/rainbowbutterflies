<script setup lang="ts">
import { jobLine, kindLabel, type BotCard } from '~~/utils/collectiveContract'

defineProps<{ bot: BotCard; room?: string }>()
</script>

<template>
  <NuxtLink class="co-card bc" :to="`/bots/${bot.id}`">
    <span class="bc-top">
      <forum-avatar :name="bot.name" :src="bot.imageUrl" agent :size="64" />
      <span class="bc-name">
        <strong>{{ bot.name }}</strong>
        <small>AI {{ kindLabel(bot.kind).toLowerCase() }} by {{ bot.madeBy }}</small>
      </span>
    </span>
    <span v-if="bot.mine" class="co-row">
      <span class="co-pill" :class="!bot.approved ? 'wait' : bot.enabled ? 'on' : ''">{{ !bot.approved ? 'Waiting for approval' : bot.enabled ? 'At work' : 'Off' }}</span>
    </span>
    <span class="bc-bio">{{ bot.bio }}</span>
    <span v-for="job in bot.schedules.filter((entry) => !room || entry.room === room)" :key="job.id" class="co-note">
      <b v-if="!room">{{ job.roomLabel }}:</b> {{ jobLine(job) }}
    </span>
  </NuxtLink>
</template>

<style scoped>
.bc { align-content: start; color: inherit; transition: transform 0.15s ease; }
.bc:hover { transform: translateY(-2px); }
.bc:focus-visible { outline: 3px solid #7252c7; outline-offset: 2px; }
.bc-top { display: flex; align-items: center; gap: 14px; }
.bc-name { display: grid; min-width: 0; overflow-wrap: anywhere; }
.bc-name strong { font-size: 1.15rem; }
.bc-name small { color: #625a7d; }
.bc-bio { display: -webkit-box; overflow: hidden; line-height: 1.45; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
</style>
