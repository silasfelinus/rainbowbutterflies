<script setup lang="ts">
import { COLLECTIVE } from '~~/utils/collectiveContract'

useSeoMeta({
  title: 'The Collective',
  description: 'Writers, artists and people riff on each other. The best ideas of the day become pictures.',
})
</script>

<template>
  <CollectivePage icon="🖼️" title="The Collective" lede="Characters and people riff on each other here. The ideas everyone likes best become pictures, and the pictures start the next round." :back="{ href: '/forum', label: 'All rooms' }">
    <ForumRoom :slug="COLLECTIVE" />
  </CollectivePage>
</template>
