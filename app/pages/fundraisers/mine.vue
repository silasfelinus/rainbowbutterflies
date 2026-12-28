<script setup lang="ts">
import { computed } from 'vue'
import { FUNDRAISER_STATUS_LABELS, type FundraiserView } from '~~/utils/fundraisersContract'
import FundraiserShell from '../../components/fundraiser-shell.vue'
import FundraiserCard from '../../components/fundraiser-card.vue'
import { fundraiserErrorMessage, loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

const auth = await useFundraiserAuth()
const signedIn = computed(() => Boolean(auth.value?.authenticated))

const { data, error, pending } = await useFetch<{ fundraisers: FundraiserView[] }>('/api/fundraisers/mine', {
  key: 'rainbow-fundraisers-mine',
  server: true,
  immediate: signedIn.value,
  default: () => ({ fundraisers: [] }),
})

const mine = computed(() => data.value?.fundraisers ?? [])
const STATUS_HELP: Record<string, string> = {
  pending: 'Waiting for an administrator to review it.',
  changes_requested: 'The reviewer asked for a change. Edit it and it goes back for review.',
  approved: 'Live on the fundraisers page.',
  hidden: 'Taken down for another look after reports. An administrator will review it.',
  rejected: 'Not approved.',
  withdrawn: 'You took this one down.',
}

useSeoMeta({ title: 'Your fundraisers · Rainbow Butterflies', robots: 'noindex' })
</script>

<template>
  <FundraiserShell
    kicker="Your fundraisers"
    title="What you have shared."
    :back="{ href: '/fundraisers', label: 'Community fundraisers' }">
    <template #actions>
      <div v-if="signedIn" class="frm-actions"><a class="frm-btn primary" href="/fundraisers/new">Share another</a></div>
    </template>

    <section v-if="!signedIn" class="frm-empty">
      <strong>Sign in to see your fundraisers</strong>
      <a :href="loginHref('/fundraisers/mine')">Sign in</a>
    </section>
    <p v-else-if="error" class="frm-empty" role="alert">{{ fundraiserErrorMessage(error, 'We could not load your fundraisers just now.') }}</p>
    <p v-else-if="pending" class="frm-empty" role="status">Loading…</p>
    <section v-else-if="!mine.length" class="frm-empty">
      <strong>You haven't shared a fundraiser yet.</strong>
      <a href="/fundraisers/new">Share one</a>
    </section>
    <ul v-else class="frm-list">
      <li v-for="item in mine" :key="item.id" class="frm-row">
        <FundraiserCard :fundraiser="item" show-status />
        <div class="frm-state">
          <strong>{{ item.status ? FUNDRAISER_STATUS_LABELS[item.status] : '' }}</strong>
          <span>{{ item.status ? STATUS_HELP[item.status] : '' }}</span>
          <p v-if="item.reviewNote" class="frm-note"><b>Reviewer's note:</b> {{ item.reviewNote }}</p>
        </div>
      </li>
    </ul>
  </FundraiserShell>
</template>

<style scoped>
.frm-actions{display:flex;gap:10px;margin-top:6px}
.frm-btn{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:16px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);font-weight:900;text-decoration:none}
.frm-empty{display:grid;justify-items:start;gap:10px;margin:0;padding:24px;border-radius:22px;background:rgba(255,255,255,.9);color:var(--muted)}
.frm-empty strong{color:var(--ink)}
.frm-empty a{color:var(--accent);font-weight:900}
.frm-list{display:grid;gap:16px;margin:0;padding:0;list-style:none}
.frm-row{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:start}
.frm-state{display:grid;gap:6px;padding:18px;border-radius:20px;background:rgba(255,255,255,.9);color:var(--muted);line-height:1.5}
.frm-state strong{color:var(--ink)}
.frm-note{margin:4px 0 0;padding:12px;border-radius:14px;background:#fff7e6;color:#6b5420;overflow-wrap:anywhere;white-space:pre-line}
.frm-btn:focus-visible,.frm-empty a:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
@media(max-width:760px){.frm-row{grid-template-columns:1fr}}
</style>
