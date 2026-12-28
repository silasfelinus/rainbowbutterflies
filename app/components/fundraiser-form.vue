<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import {
  FUNDRAISER_CAUSES,
  FUNDRAISER_LIMITS,
  FUNDRAISER_PLATFORMS,
  FUNDRAISER_RELATIONS,
  FundraiserInputError,
  causeOf,
  cleanDonationUrl,
  cleanFundraiserInput,
  platformLabel,
  type FundraiserView,
} from '~~/utils/fundraisersContract'
import type { SetupStep } from '~~/utils/setupSteps'
import SetupSteps from './setup-steps.vue'
import { fundraiserErrorField, fundraiserErrorMessage } from '../composables/useFundraisers'

const props = defineProps<{ existing?: FundraiserView | null }>()

const form = reactive({
  cause: props.existing?.cause ?? '',
  title: props.existing?.title ?? '',
  summary: props.existing?.summary ?? '',
  donationUrl: props.existing?.donationUrl ?? '',
  story: props.existing?.story ?? '',
  beneficiary: props.existing?.beneficiary ?? '',
  relation: props.existing?.relation ?? '',
  confirmed: false,
})

const step = ref(0)
const sending = ref(false)
const errorMessage = ref('')
const errorField = ref<string | null>(null)
const done = ref<FundraiserView | null>(null)

const STEP_NAMES = ['The cause', 'The link', 'The story', 'Check and send']
const STEP_FIELDS: string[][] = [
  ['cause', 'title', 'summary'],
  ['donationUrl'],
  ['story', 'beneficiary', 'relation'],
  ['confirmed'],
]

const steps = computed<SetupStep[]>(() =>
  STEP_NAMES.map((label, index) => ({
    label,
    state: index < step.value ? 'done' : index === step.value ? 'current' : 'todo',
  })),
)

const linkCheck = computed(() => {
  if (!form.donationUrl.trim()) return null
  try {
    const { platform } = cleanDonationUrl(form.donationUrl)
    return { ok: true, text: `Looks good: this is a ${platformLabel(platform)} link.` }
  } catch (error) {
    return { ok: false, text: error instanceof FundraiserInputError ? error.message : 'That link does not work here.' }
  }
})

const preview = computed<FundraiserView>(() => {
  const cause = causeOf(form.cause)
  let platform: FundraiserView['platform'] = 'gofundme'
  try {
    platform = cleanDonationUrl(form.donationUrl).platform
  } catch {}
  return {
    id: props.existing?.id ?? 0,
    title: form.title.trim() || 'Your fundraiser',
    summary: form.summary.trim(),
    story: form.story.trim(),
    cause: cause.key,
    causeLabel: cause.label,
    causeEmoji: cause.emoji,
    beneficiary: form.beneficiary.trim(),
    relation: (form.relation || 'supporter') as FundraiserView['relation'],
    donationUrl: form.donationUrl.trim(),
    platform,
    platformLabel: platformLabel(platform),
    organizer: null,
    approvedAt: null,
    updatedAt: '',
  }
})

function count(value: string, max: number) {
  return `${value.trim().length}/${max}`
}

/** Checks only the fields on the current step, using the shared rules. */
function stepError(index: number) {
  try {
    cleanFundraiserInput({ ...form, confirmed: true })
    return null
  } catch (error) {
    if (error instanceof FundraiserInputError) {
      const owner = STEP_FIELDS.findIndex((fields) => fields.includes(error.field))
      if (owner <= index) return error
      return null
    }
    return null
  }
}

function next() {
  const error = stepError(step.value)
  if (error) {
    errorMessage.value = error.message
    errorField.value = error.field
    step.value = STEP_FIELDS.findIndex((fields) => fields.includes(error.field))
    return
  }
  errorMessage.value = ''
  errorField.value = null
  step.value = Math.min(step.value + 1, STEP_NAMES.length - 1)
}

function back() {
  errorMessage.value = ''
  errorField.value = null
  step.value = Math.max(step.value - 1, 0)
}

async function send() {
  errorMessage.value = ''
  errorField.value = null
  try {
    cleanFundraiserInput(form)
  } catch (error) {
    if (error instanceof FundraiserInputError) {
      errorMessage.value = error.message
      errorField.value = error.field
      step.value = Math.max(0, STEP_FIELDS.findIndex((fields) => fields.includes(error.field)))
      return
    }
  }
  sending.value = true
  try {
    const body = { ...form }
    const result = props.existing
      ? await $fetch<{ fundraiser: FundraiserView | null }>(`/api/fundraisers/${props.existing.id}`, { method: 'PATCH', body })
      : await $fetch<{ fundraiser: FundraiserView | null }>('/api/fundraisers', { method: 'POST', body })
    done.value = result.fundraiser ?? preview.value
  } catch (error) {
    errorMessage.value = fundraiserErrorMessage(error, 'We could not send that. Please try again.')
    const field = fundraiserErrorField(error)
    errorField.value = field
    if (field) step.value = Math.max(0, STEP_FIELDS.findIndex((fields) => fields.includes(field)))
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section v-if="done" class="fr-done" role="status" data-testid="fundraiser-sent">
    <span class="fr-done-icon" aria-hidden="true">🦋</span>
    <h2>{{ existing ? 'Saved. Your changes are waiting for review.' : 'Thanks! Your fundraiser is waiting for review.' }}</h2>
    <p>
      A Rainbow Butterflies administrator checks every fundraiser before it goes live. You can see how it is going on
      your fundraisers page.
    </p>
    <div class="fr-actions">
      <a class="fr-btn primary" href="/fundraisers/mine">See your fundraisers</a>
      <a class="fr-btn" href="/fundraisers">Back to fundraisers</a>
    </div>
  </section>

  <form v-else class="fr-form" novalidate @submit.prevent="step === STEP_NAMES.length - 1 ? send() : next()">
    <SetupSteps :steps="steps" label="Fundraiser steps" />

    <div v-if="errorMessage" class="fr-alert" role="alert">{{ errorMessage }}</div>

    <fieldset v-show="step === 0" class="fr-panel">
      <legend>What is it for?</legend>
      <div class="fr-causes" role="radiogroup" aria-label="Cause">
        <label v-for="cause in FUNDRAISER_CAUSES" :key="cause.key" class="fr-cause" :data-picked="form.cause === cause.key">
          <input v-model="form.cause" type="radio" name="cause" :value="cause.key" >
          <span aria-hidden="true">{{ cause.emoji }}</span>
          <small>{{ cause.label }}</small>
        </label>
      </div>
      <label class="fr-field" :data-error="errorField === 'title'">
        <span>Title <small>{{ count(form.title, FUNDRAISER_LIMITS.title.max) }}</small></span>
        <input v-model="form.title" type="text" :maxlength="FUNDRAISER_LIMITS.title.max" placeholder="Nets for Lakeside Village" >
      </label>
      <label class="fr-field" :data-error="errorField === 'summary'">
        <span>One-line summary <small>{{ count(form.summary, FUNDRAISER_LIMITS.summary.max) }}</small></span>
        <input v-model="form.summary" type="text" :maxlength="FUNDRAISER_LIMITS.summary.max" placeholder="What the money does, in a sentence." >
      </label>
    </fieldset>

    <fieldset v-show="step === 1" class="fr-panel">
      <legend>Where do people give?</legend>
      <p class="fr-help">
        Rainbow Butterflies never takes money. Paste the link to the fundraiser on one of these trusted sites, which run
        their own checks and handle payments:
      </p>
      <ul class="fr-platforms">
        <li v-for="platform in FUNDRAISER_PLATFORMS" :key="platform.key">{{ platform.label }}</li>
      </ul>
      <label class="fr-field" :data-error="errorField === 'donationUrl'">
        <span>Donation link</span>
        <input v-model="form.donationUrl" type="url" inputmode="url" :maxlength="FUNDRAISER_LIMITS.url.max" placeholder="https://www.gofundme.com/f/your-fundraiser" >
      </label>
      <p v-if="linkCheck" class="fr-check" :data-ok="linkCheck.ok">{{ linkCheck.text }}</p>
      <p class="fr-help small">Payment apps, crypto wallets and link shorteners are not accepted.</p>
    </fieldset>

    <fieldset v-show="step === 2" class="fr-panel">
      <legend>Tell the story</legend>
      <label class="fr-field" :data-error="errorField === 'story'">
        <span>The story <small>{{ count(form.story, FUNDRAISER_LIMITS.story.max) }}</small></span>
        <textarea v-model="form.story" rows="7" :maxlength="FUNDRAISER_LIMITS.story.max" placeholder="Who needs help, what the money pays for, and why it matters. Plain facts work best." />
      </label>
      <label class="fr-field" :data-error="errorField === 'beneficiary'">
        <span>Who receives the money?</span>
        <input v-model="form.beneficiary" type="text" :maxlength="FUNDRAISER_LIMITS.beneficiary.max" placeholder="A person, family, school or charity" >
      </label>
      <div class="fr-field" :data-error="errorField === 'relation'" role="radiogroup" aria-label="How you know this fundraiser">
        <span>How do you know this fundraiser?</span>
        <label v-for="relation in FUNDRAISER_RELATIONS" :key="relation.key" class="fr-radio">
          <input v-model="form.relation" type="radio" name="relation" :value="relation.key" >
          {{ relation.label }}
        </label>
      </div>
      <p class="fr-help small">Please leave links out of the text. The donation link has its own box.</p>
    </fieldset>

    <fieldset v-show="step === 3" class="fr-panel">
      <legend>Check and send</legend>
      <div class="fr-preview">
        <p class="fr-preview-head"><span aria-hidden="true">{{ preview.causeEmoji }}</span> {{ preview.causeLabel }} · on {{ preview.platformLabel }}</p>
        <h3>{{ preview.title }}</h3>
        <p>{{ preview.summary }}</p>
        <p class="fr-preview-story">{{ preview.story }}</p>
        <p class="fr-preview-meta">Money goes to {{ preview.beneficiary || '…' }}</p>
      </div>
      <label class="fr-confirm" :data-error="errorField === 'confirmed'">
        <input v-model="form.confirmed" type="checkbox" >
        <span>This fundraiser is real, the link goes where I say, and the story is true as far as I know.</span>
      </label>
      <p class="fr-help small">
        An administrator reviews every fundraiser before it goes live. Editing a live fundraiser sends it back for
        review.
      </p>
    </fieldset>

    <div class="fr-actions">
      <button v-if="step > 0" type="button" class="fr-btn" @click="back">Back</button>
      <button v-if="step < STEP_NAMES.length - 1" type="submit" class="fr-btn primary">Next</button>
      <button v-else type="submit" class="fr-btn primary" :disabled="sending" data-testid="fundraiser-send">
        {{ sending ? 'Sending…' : existing ? 'Save and send for review' : 'Send for review' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
*{box-sizing:border-box}
.fr-form,.fr-done{display:grid;gap:16px}
.fr-panel{display:grid;gap:14px;min-width:0;margin:0;padding:22px;border:0;border-radius:26px;background:rgba(255,255,255,.92);box-shadow:0 16px 44px rgba(150, 50, 90, 0.08)}
.fr-panel legend{float:left;width:100%;margin:0 0 4px;padding:0;color:var(--ink);font-size:1.3rem;font-weight:900}
.fr-causes{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.fr-cause{position:relative;display:grid;justify-items:center;gap:4px;padding:12px 8px;border:2px solid var(--line);border-radius:18px;background:#fff;cursor:pointer;text-align:center}
.fr-cause input{position:absolute;opacity:0;pointer-events:none}
.fr-cause span{font-size:1.7rem}
.fr-cause small{color:var(--muted);font-size:0.8rem;font-weight:800}
.fr-cause[data-picked="true"]{border-color:var(--accent);background:var(--tint);box-shadow:0 8px 20px rgba(150, 50, 90, 0.14)}
.fr-cause:focus-within{outline:3px solid var(--accent);outline-offset:2px}
.fr-field{display:grid;gap:6px;min-width:0}
.fr-field>span{display:flex;justify-content:space-between;gap:8px;color:var(--ink);font-size:.88rem;font-weight:800}
.fr-field small{color:var(--muted);font-weight:700}
.fr-field input,.fr-field textarea{width:100%;min-height:46px;padding:11px 14px;border:2px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font:inherit}
.fr-field textarea{resize:vertical;line-height:1.5}
.fr-field input:focus,.fr-field textarea:focus{outline:none;border-color:var(--accent)}
.fr-field[data-error="true"] input,.fr-field[data-error="true"] textarea{border-color:#d9727d}
.fr-radio{display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 12px;border:2px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font-size:.9rem}
.fr-help{margin:0;color:var(--muted);font-size:.9rem;line-height:1.55}
.fr-help.small{font-size:.8rem}
.fr-platforms{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
.fr-platforms li{padding:5px 10px;border-radius:999px;background:var(--tint);color:var(--accent);font-size:0.8rem;font-weight:800}
.fr-check{margin:0;padding:10px 12px;border-radius:12px;font-size:.84rem;line-height:1.45}
.fr-check[data-ok="true"]{background:#e9f8ee;color:#2f6b40}
.fr-check[data-ok="false"]{background:#fff3f2;color:#8b4e55}
.fr-preview{display:grid;gap:6px;padding:18px;border-radius:20px;background:linear-gradient(160deg,var(--tint),#fff 65%)}
.fr-preview h3{margin:0;color:var(--ink);font-size:1.2rem;overflow-wrap:anywhere}
.fr-preview p{margin:0;color:var(--muted);font-size:.88rem;line-height:1.5;overflow-wrap:anywhere}
.fr-preview-head{font-weight:800;color:var(--accent)!important}
.fr-preview-story{white-space:pre-line;max-height:12rem;overflow:auto}
.fr-preview-meta{font-weight:700}
.fr-confirm{display:flex;align-items:flex-start;gap:12px;padding:14px;border:2px solid var(--line);border-radius:16px;background:#fff;color:var(--ink);font-size:.9rem;line-height:1.5}
.fr-confirm input{width:22px;height:22px;margin-top:2px;flex:none}
.fr-confirm[data-error="true"]{border-color:#d9727d}
.fr-alert{padding:12px 14px;border:1px solid #efd2d2;border-radius:14px;background:#fff5f4;color:#8b4e55;font-size:.88rem;line-height:1.5}
.fr-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px}
.fr-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border:2px solid var(--line-strong);border-radius:16px;background:#fff;color:var(--accent);font:inherit;font-weight:900;text-decoration:none;cursor:pointer}
.fr-btn.primary{border-color:transparent;background:linear-gradient(135deg,var(--tone),var(--tone));color:#fff;box-shadow:0 10px 26px rgba(150, 50, 90, 0.3)}
.fr-btn:disabled{opacity:.6;cursor:wait}
.fr-btn:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.fr-done{justify-items:center;padding:32px 22px;border-radius:28px;background:rgba(255,255,255,.94);text-align:center;box-shadow:0 16px 44px rgba(150, 50, 90, 0.08)}
.fr-done-icon{font-size:3rem}
.fr-done h2{margin:0;color:var(--ink);font-size:1.4rem}
.fr-done p{max-width:520px;margin:0;color:var(--muted);line-height:1.6}
@media(max-width:520px){.fr-panel{padding:16px}.fr-actions{justify-content:stretch}.fr-btn{flex:1}}
</style>
