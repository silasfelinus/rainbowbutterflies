<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import {
  FUNDRAISER_LIMITS,
  FUNDRAISER_RELATIONS,
  FUNDRAISER_REPORT_REASONS,
  FUNDRAISER_STATUS_LABELS,
  editableStatus,
  type FundraiserView,
} from '~~/utils/fundraisersContract'
import FundraiserShell from '../../../components/fundraiser-shell.vue'
import { fundraiserErrorMessage, loginHref, useFundraiserAuth } from '../../../composables/useFundraisers'

const route = useRoute()
const id = computed(() => String(route.params.id ?? ''))
const auth = await useFundraiserAuth()
const { data, error } = await useFetch<{ fundraiser: FundraiserView }>(() => `/api/fundraisers/${encodeURIComponent(id.value)}`, {
  key: `rainbow-fundraiser-${id.value}`,
  server: true,
})

if (import.meta.server && error.value) {
  setResponseStatus(useRequestEvent()!, 404)
}

const fundraiser = computed(() => data.value?.fundraiser ?? null)
const relationLabel = computed(() => FUNDRAISER_RELATIONS.find((entry) => entry.key === fundraiser.value?.relation)?.label ?? '')
const isOwner = computed(() => Boolean(fundraiser.value?.isOwner))
const canEdit = computed(() => isOwner.value && Boolean(fundraiser.value?.status && editableStatus(fundraiser.value.status)))
const canWithdraw = computed(() => isOwner.value && fundraiser.value?.status !== 'withdrawn' && fundraiser.value?.status !== 'rejected')
const isLive = computed(() => !fundraiser.value?.status || fundraiser.value.status === 'approved')

const report = reactive({ open: false, reason: '', details: '', sending: false, message: '', error: '' })
const withdrawState = ref({ confirming: false, sending: false, error: '' })

async function sendReport() {
  report.error = ''
  if (!report.reason) {
    report.error = 'Pick a reason for the report.'
    return
  }
  report.sending = true
  try {
    const result = await $fetch<{ message: string }>(`/api/fundraisers/${fundraiser.value!.id}/report`, {
      method: 'POST',
      body: { reason: report.reason, details: report.details },
    })
    report.message = result.message
    report.open = false
  } catch (failure) {
    report.error = fundraiserErrorMessage(failure, 'We could not send your report. Please try again.')
  } finally {
    report.sending = false
  }
}

async function withdraw() {
  withdrawState.value.sending = true
  withdrawState.value.error = ''
  try {
    const result = await $fetch<{ fundraiser: FundraiserView | null }>(`/api/fundraisers/${fundraiser.value!.id}/withdraw`, { method: 'POST' })
    if (result.fundraiser && data.value) data.value = { fundraiser: result.fundraiser }
    withdrawState.value.confirming = false
  } catch (failure) {
    withdrawState.value.error = fundraiserErrorMessage(failure, 'We could not take it down just now.')
  } finally {
    withdrawState.value.sending = false
  }
}

useSeoMeta({
  title: () => (fundraiser.value ? `${fundraiser.value.title} · Rainbow Butterflies` : 'Fundraiser · Rainbow Butterflies'),
  description: () => fundraiser.value?.summary ?? 'A community fundraiser on Rainbow Butterflies.',
  robots: () => (fundraiser.value && isLive.value ? undefined : 'noindex'),
})
</script>

<template>
  <FundraiserShell
    v-if="!fundraiser"
    kicker="Community fundraisers"
    title="That fundraiser isn't here."
    lede="It may still be waiting for review, or it may have been taken down."
    :back="{ href: '/fundraisers', label: 'Community fundraisers' }" />

  <FundraiserShell
    v-else
    :kicker="`${fundraiser.causeEmoji} ${fundraiser.causeLabel}`"
    :title="fundraiser.title"
    :lede="fundraiser.summary"
    :back="{ href: isOwner ? '/fundraisers/mine' : '/fundraisers', label: isOwner ? 'Your fundraisers' : 'Community fundraisers' }">
    <section v-if="isOwner" class="frd-owner" aria-label="Your fundraiser">
      <div>
        <strong>This is yours. Status: {{ fundraiser.status ? FUNDRAISER_STATUS_LABELS[fundraiser.status] : '' }}</strong>
        <p v-if="fundraiser.reviewNote" class="frd-note"><b>Reviewer's note:</b> {{ fundraiser.reviewNote }}</p>
        <p v-if="!isLive" class="frd-muted">Only you can see this page until it is approved.</p>
      </div>
      <div class="frd-owner-actions">
        <a v-if="canEdit" class="frd-btn" :href="`/fundraisers/${fundraiser.id}/edit`">Edit</a>
        <template v-if="canWithdraw">
          <button v-if="!withdrawState.confirming" type="button" class="frd-btn" @click="withdrawState.confirming = true">Take it down</button>
          <template v-else>
            <span class="frd-muted">Take it down for good?</span>
            <button type="button" class="frd-btn danger" :disabled="withdrawState.sending" @click="withdraw">Yes, take it down</button>
            <button type="button" class="frd-btn" @click="withdrawState.confirming = false">Keep it</button>
          </template>
        </template>
      </div>
      <p v-if="withdrawState.error" class="frd-error" role="alert">{{ withdrawState.error }}</p>
    </section>

    <div class="frd-layout">
      <article class="frd-story">
        <h2>The story</h2>
        <p class="frd-text">{{ fundraiser.story }}</p>
        <dl class="frd-facts">
          <div><dt>Money goes to</dt><dd>{{ fundraiser.beneficiary }}</dd></div>
          <div v-if="fundraiser.organizer"><dt>Shared by</dt><dd>{{ fundraiser.organizer }}<span v-if="relationLabel"> · {{ relationLabel.toLowerCase() }}</span></dd></div>
          <div><dt>Donation site</dt><dd>{{ fundraiser.platformLabel }}</dd></div>
        </dl>
      </article>

      <aside class="frd-give">
        <a
          class="frd-donate"
          :href="fundraiser.donationUrl"
          target="_blank"
          rel="noopener noreferrer nofollow"
          data-testid="fundraiser-donate">
          Give on {{ fundraiser.platformLabel }} ↗
        </a>
        <p class="frd-muted">
          Your gift goes straight to {{ fundraiser.platformLabel }}. Rainbow Butterflies doesn't collect money.
          An administrator reviewed this fundraiser, but that isn't a guarantee, so please read the donation page before you give.
        </p>

        <div class="frd-report">
          <p v-if="report.message" class="frd-thanks" role="status">{{ report.message }}</p>
          <template v-else-if="!isOwner">
            <button v-if="!report.open" type="button" class="frd-link" @click="report.open = true">🚩 Report this fundraiser</button>
            <form v-else-if="auth?.authenticated" class="frd-report-form" @submit.prevent="sendReport">
              <fieldset>
                <legend>What's wrong?</legend>
                <label v-for="reason in FUNDRAISER_REPORT_REASONS" :key="reason.key" class="frd-radio">
                  <input v-model="report.reason" type="radio" name="report-reason" :value="reason.key" >
                  {{ reason.label }}
                </label>
              </fieldset>
              <label class="frd-field">
                <span>Anything else we should know? (optional)</span>
                <textarea v-model="report.details" rows="3" :maxlength="FUNDRAISER_LIMITS.reportDetails.max" />
              </label>
              <p v-if="report.error" class="frd-error" role="alert">{{ report.error }}</p>
              <div class="frd-owner-actions">
                <button type="submit" class="frd-btn primary" :disabled="report.sending">{{ report.sending ? 'Sending…' : 'Send report' }}</button>
                <button type="button" class="frd-btn" @click="report.open = false">Cancel</button>
              </div>
            </form>
            <p v-else class="frd-muted">
              <a :href="loginHref(`/fundraisers/${fundraiser.id}`)">Sign in</a> to report a fundraiser. It helps us keep reports honest.
            </p>
          </template>
        </div>
      </aside>
    </div>
  </FundraiserShell>
</template>

<style scoped>
.frd-owner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:18px;border-radius:22px;background:var(--tint);color:var(--accent)}
.frd-owner p{margin:6px 0 0}
.frd-owner-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.frd-note{padding:10px 12px;border-radius:12px;background:#fff7e6;color:#6b5420;white-space:pre-line;overflow-wrap:anywhere}
.frd-layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);gap:20px;align-items:start}
.frd-story,.frd-give{display:grid;gap:14px;padding:24px;border-radius:26px;background:rgba(255,255,255,.94);box-shadow:0 16px 44px rgba(150, 50, 90, 0.08)}
.frd-give{position:sticky;top:20px}
.frd-story h2{margin:0;color:var(--ink)}
.frd-text{margin:0;color:var(--muted);line-height:1.7;white-space:pre-line;overflow-wrap:anywhere}
.frd-facts{display:grid;gap:10px;margin:0}
.frd-facts div{display:grid;gap:2px;padding:12px 14px;border-radius:14px;background:var(--tint)}
.frd-facts dt{color:var(--muted);font-size:0.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
.frd-facts dd{margin:0;color:var(--ink);font-weight:700;overflow-wrap:anywhere}
.frd-donate{display:flex;align-items:center;justify-content:center;min-height:60px;padding:0 20px;border-radius:20px;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);font-size:1.1rem;font-weight:900;text-align:center;text-decoration:none;box-shadow:0 12px 30px rgba(150, 50, 90, 0.35)}
.frd-muted{margin:0;color:var(--muted);font-size:.85rem;line-height:1.55}
.frd-muted a{color:var(--accent);font-weight:800}
.frd-report{padding-top:10px;border-top:1px solid var(--line)}
.frd-link{padding:8px 0;border:0;background:none;color:#8b4e55;font:inherit;font-size:.86rem;font-weight:800;cursor:pointer}
.frd-report-form{display:grid;gap:12px}
.frd-report-form fieldset{display:grid;gap:6px;margin:0;padding:0;border:0}
.frd-report-form legend{margin-bottom:6px;color:var(--ink);font-weight:900}
.frd-radio{display:flex;align-items:center;gap:10px;min-height:42px;padding:6px 10px;border:1px solid var(--line);border-radius:12px;color:var(--muted);font-size:.86rem}
.frd-field{display:grid;gap:6px;color:var(--muted);font-size:.84rem;font-weight:700}
.frd-field textarea{width:100%;padding:10px 12px;border:2px solid var(--line);border-radius:12px;font:inherit;resize:vertical}
.frd-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border:2px solid var(--line-strong);border-radius:14px;background:#fff;color:var(--accent);font:inherit;font-weight:900;text-decoration:none;cursor:pointer}
.frd-btn.primary{border-color:transparent;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink)}
.frd-btn.danger{border-color:transparent;background:#b6505c;color:#fff}
.frd-btn:disabled{opacity:.6;cursor:wait}
.frd-error{margin:0;color:#8b4e55;font-size:.85rem}
.frd-thanks{margin:0;padding:12px;border-radius:12px;background:#e9f8ee;color:#2f6b40;font-size:.86rem}
.frd-donate:focus-visible,.frd-btn:focus-visible,.frd-link:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
@media(max-width:820px){.frd-layout{grid-template-columns:1fr}.frd-give{position:static}.frd-story,.frd-give{padding:18px}}
</style>
