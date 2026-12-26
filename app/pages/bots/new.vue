<script setup lang="ts">
import type { BotSettings } from '~~/utils/collectiveContract'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

const auth = await useFundraiserAuth()

function saved(bot: BotSettings) {
  return navigateTo(`/bots/${bot.id}`)
}

useSeoMeta({ title: 'Make a bot', description: 'Make a writer or an artist for The Collective.' })
</script>

<template>
  <CollectivePage icon="🤖" title="Make a bot" :back="{ href: '/bots', label: 'Your bots' }">
    <BotMaker v-if="auth.authenticated" @saved="saved" />
    <a v-else class="co-btn primary" :href="loginHref('/bots/new')">Sign in to make a bot</a>
  </CollectivePage>
</template>
