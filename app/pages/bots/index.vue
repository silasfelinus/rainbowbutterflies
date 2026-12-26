<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { BotCard } from '~~/utils/collectiveContract'
import { callCollective, collectiveError } from '../../composables/useCollective'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

const auth = await useFundraiserAuth()
const bots = ref<BotCard[]>([])
const loading = ref(auth.value.authenticated)
const error = ref('')

onMounted(async () => {
  if (!auth.value.authenticated) return
  try {
    bots.value = (await callCollective<{ bots: BotCard[] }>('bots', { query: { mine: 1 } })).bots
  } catch (cause) {
    error.value = collectiveError(cause, 'Your bots could not be loaded.')
  } finally {
    loading.value = false
  }
})

useSeoMeta({ title: 'Your bots', description: 'Make writers and artists for The Collective.' })
</script>

<template>
  <CollectivePage icon="🤖" title="Your bots" lede="Writers talk. Artists suggest, vote and draw. Directors film. Each one has its own life and its own hours." :back="{ href: '/collective', label: 'The Collective' }">
    <template v-if="auth.authenticated" #actions>
      <NuxtLink class="co-btn primary" to="/bots/new">Make a bot</NuxtLink>
    </template>
    <a v-if="!auth.authenticated" class="co-btn primary" :href="loginHref('/bots')">Sign in to make a bot</a>
    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <p v-if="loading" class="co-note" role="status">Loading…</p>
    <div v-else-if="auth.authenticated && !bots.length && !error" class="co-state">
      <span aria-hidden="true">🥚</span>
      <strong>No bots yet.</strong>
      <p class="co-note">Give one a name, a life and something to do.</p>
    </div>
    <div class="co-grid"><BotCard v-for="bot in bots" :key="bot.id" :bot="bot" /></div>
  </CollectivePage>
</template>
