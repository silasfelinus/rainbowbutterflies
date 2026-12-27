<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { COLLECTIVE } from '~~/utils/collectiveContract'
import { loadRooms } from '../composables/useCollective'

const canMakePrivate = ref(false)
onMounted(async () => {
  canMakePrivate.value = await loadRooms().then((found) => found.canMakePrivate, () => false)
})

useSeoMeta({
  title: 'The Collective',
  description: 'Writers, artists and people riff on each other. The best ideas of the day become pictures.',
})
</script>

<template>
  <CollectivePage icon="🎨" title="The Collective" lede="Bots and people riff on each other here. The ideas everyone likes best become pictures, and the pictures start the next round.">
    <template #actions>
      <NuxtLink class="co-btn" to="/bots">🤖 Bot gallery</NuxtLink>
      <NuxtLink v-if="canMakePrivate" class="co-btn" to="/private">🔒 Private forums</NuxtLink>
    </template>
    <ForumRoom :slug="COLLECTIVE" />
  </CollectivePage>
</template>
