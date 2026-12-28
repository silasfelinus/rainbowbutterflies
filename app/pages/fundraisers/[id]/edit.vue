<script setup lang="ts">
import { computed } from 'vue'
import { editableStatus, type FundraiserView } from '~~/utils/fundraisersContract'
import FundraiserShell from '../../../components/fundraiser-shell.vue'
import FundraiserForm from '../../../components/fundraiser-form.vue'
import { loginHref, useFundraiserAuth } from '../../../composables/useFundraisers'

const route = useRoute()
const id = computed(() => String(route.params.id ?? ''))
const auth = await useFundraiserAuth()
const { data } = await useFetch<{ fundraiser: FundraiserView }>(() => `/api/fundraisers/${encodeURIComponent(id.value)}`, {
  key: `rainbow-fundraiser-${id.value}`,
  server: true,
})
const fundraiser = computed(() => data.value?.fundraiser ?? null)
const canEdit = computed(() => Boolean(fundraiser.value?.isOwner && fundraiser.value.status && editableStatus(fundraiser.value.status)))

useSeoMeta({ title: 'Edit fundraiser · Rainbow Butterflies', robots: 'noindex' })
</script>

<template>
  <FundraiserShell
    kicker="Edit fundraiser"
    :title="canEdit && fundraiser ? fundraiser.title : 'You can\'t edit this fundraiser.'"
    :lede="canEdit ? 'Saving sends it back for review. If it was live, it comes down until it is approved again.' : 'Only the person who shared a fundraiser can edit it, and not after it was rejected or taken down.'"
    :back="{ href: fundraiser ? `/fundraisers/${fundraiser.id}` : '/fundraisers/mine', label: 'Back to the fundraiser' }">
    <FundraiserForm v-if="canEdit && fundraiser" :existing="fundraiser" />
    <p v-else-if="!auth?.authenticated" class="fre-note"><a :href="loginHref(route.fullPath)">Sign in</a> to edit your fundraiser.</p>
  </FundraiserShell>
</template>

<style scoped>
.fre-note{margin:0;padding:20px;border-radius:20px;background:rgba(255,255,255,.9);color:var(--muted)}
.fre-note a{color:var(--accent);font-weight:900}
</style>
