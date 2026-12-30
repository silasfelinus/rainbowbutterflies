<script setup lang="ts">
definePageMeta({ layout: 'bare' })
const route = useRoute()
const config = useRuntimeConfig()
useResponseHeader('Cache-Control').value = 'private, no-store'
useResponseHeader('Referrer-Policy').value = 'no-referrer'
useResponseHeader('X-Robots-Tag').value = 'noindex, nofollow'
const offer = typeof route.query.offer === 'string' ? route.query.offer : ''
const { data, error } = await useFetch<{ title: string; pitch: string }>('/api/mission/club-invitation', {
  query: { offer },
})
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: 'That invitation isn’t available.', fatal: true })
useSeoMeta({
  title: 'A shared Against Malaria pitch',
  description: 'A visitor shared another way to see the Against Malaria fundraiser.',
  ogTitle: 'A shared Against Malaria pitch',
  ogDescription: 'See one more way to support the Against Malaria fundraiser.',
  ogType: 'website',
  robots: 'noindex, nofollow',
  referrer: 'no-referrer',
})
</script>

<template>
  <main v-if="data" class="shared-club">
    <p>Against Malaria • Shared pitch</p>
    <h1>{{ data.title }}</h1>
    <p>{{ data.pitch }}</p>
    <p>This link is for viewing the pitch only.</p>
    <a :href="config.public.fundraiserUrl" target="_blank" rel="noopener noreferrer">Donate</a>
    <a href="/malaria">Explore the other pitches</a>
  </main>
</template>

<style scoped>
.shared-club{max-width:38rem;margin:10vh auto;padding:1.5rem;border-radius:1rem;background:#fff3ac;color:#32254c}
.shared-club a{display:inline-flex;align-items:center;min-height:44px;margin-inline-end:1rem;color:#402a75}
</style>
