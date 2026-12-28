<script setup lang="ts">
import { computed, ref } from 'vue'
import { FUNDRAISER_CAUSES, type FundraiserView } from '~~/utils/fundraisersContract'
import FundraiserShell from '../../components/fundraiser-shell.vue'
import FundraiserCard from '../../components/fundraiser-card.vue'
import { loginHref, useFundraiserAuth } from '../../composables/useFundraisers'

type ListResponse = { available: boolean; fundraisers: FundraiserView[]; message?: string }

const auth = await useFundraiserAuth()
const { data } = await useFetch<ListResponse>('/api/fundraisers', {
  key: 'rainbow-fundraisers',
  server: true,
  default: (): ListResponse => ({ available: true, fundraisers: [] }),
})

const cause = ref<string>('all')
const all = computed(() => data.value?.fundraisers ?? [])
const shown = computed(() => (cause.value === 'all' ? all.value : all.value.filter((item) => item.cause === cause.value)))
const usedCauses = computed(() => FUNDRAISER_CAUSES.filter((entry) => all.value.some((item) => item.cause === entry.key)))
const startHref = computed(() => (auth.value?.authenticated ? '/fundraisers/new' : loginHref('/fundraisers/new')))

useSeoMeta({
  title: 'Community fundraisers · Rainbow Butterflies',
  description: 'Good causes shared by the Rainbow Butterflies community. Every fundraiser is reviewed before it goes live, and gifts go straight to trusted donation sites.',
})
</script>

<template>
  <FundraiserShell
    kicker="Community fundraisers"
    title="Good causes, shared by people here."
    lede="Members share fundraisers they care about. An administrator reviews each one before it appears, and every gift goes straight to a trusted donation site. Rainbow Butterflies never touches the money.">
    <template #actions>
      <div class="frl-actions">
        <a class="frl-btn primary" :href="startHref">Share a fundraiser</a>
        <a v-if="auth?.authenticated" class="frl-btn" href="/fundraisers/mine">Your fundraisers</a>
      </div>
    </template>

    <section class="frl-safe" aria-label="How we keep this safe">
      <div><span aria-hidden="true">👀</span><strong>Reviewed first</strong><small>A person checks every fundraiser before anyone sees it.</small></div>
      <div><span aria-hidden="true">🔗</span><strong>Trusted sites only</strong><small>Links go to GoFundMe, JustGiving, GlobalGiving and similar sites, or straight to known charities.</small></div>
      <div><span aria-hidden="true">🚩</span><strong>Easy to report</strong><small>Anything that looks wrong can be reported, and reported fundraisers come down for another look.</small></div>
    </section>

    <section class="frl-panel" aria-labelledby="frl-list-title">
      <div class="frl-head">
        <h2 id="frl-list-title">Live now</h2>
        <div v-if="usedCauses.length > 1" class="frl-filters" role="group" aria-label="Filter by cause">
          <button type="button" :class="{ active: cause === 'all' }" :aria-pressed="cause === 'all'" @click="cause = 'all'">All</button>
          <button v-for="entry in usedCauses" :key="entry.key" type="button" :class="{ active: cause === entry.key }" :aria-pressed="cause === entry.key" @click="cause = entry.key">
            <span aria-hidden="true">{{ entry.emoji }}</span> {{ entry.label }}
          </button>
        </div>
      </div>

      <p v-if="data && !data.available" class="frl-empty" role="status">{{ data.message }}</p>
      <div v-else-if="shown.length" class="frl-grid">
        <FundraiserCard v-for="item in shown" :key="item.id" :fundraiser="item" />
      </div>
      <div v-else class="frl-empty">
        <strong>No fundraisers are live yet.</strong>
        <span>Know a good cause? Share it and it will appear here once it has been reviewed.</span>
      </div>
    </section>

    <p class="frl-note">
      Reviewed doesn't mean guaranteed. Please read each fundraiser and its donation page before you give.
      Our own cause is malaria prevention: <a href="/malaria">hear the pitch</a>.
    </p>
  </FundraiserShell>
</template>

<style scoped>
.frl-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.frl-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border:2px solid var(--line-strong);border-radius:16px;background:#fff;color:var(--accent);font-weight:900;text-decoration:none}
.frl-btn.primary{border-color:transparent;background:linear-gradient(135deg,var(--tone),var(--tone));color:#fff;box-shadow:0 10px 26px rgba(150, 50, 90, 0.3)}
.frl-btn:focus-visible,.frl-filters button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.frl-safe{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.frl-safe div{display:grid;gap:4px;padding:16px;border-radius:20px;background:rgba(255,255,255,.85);box-shadow:0 10px 30px rgba(150, 50, 90, 0.06)}
.frl-safe span{font-size:1.5rem}
.frl-safe strong{color:var(--ink)}
.frl-safe small{color:var(--muted);line-height:1.45}
.frl-panel{display:grid;gap:16px;padding:22px;border-radius:26px;background:rgba(255,255,255,.7)}
.frl-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.frl-head h2{margin:0;color:var(--ink)}
.frl-filters{display:flex;flex-wrap:wrap;gap:6px}
.frl-filters button{min-height:40px;padding:0 14px;border:1px solid var(--line-strong);border-radius:999px;background:#fff;color:var(--muted);font:inherit;font-size:.8rem;font-weight:800;cursor:pointer}
.frl-filters button.active{border-color:var(--accent);background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink)}
.frl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.frl-empty{display:grid;gap:6px;margin:0;padding:24px;border-radius:20px;background:var(--tint);color:var(--muted);line-height:1.5}
.frl-empty strong{color:var(--ink)}
.frl-note{margin:0;color:var(--muted);font-size:.85rem;line-height:1.5}
.frl-note a{color:var(--accent);font-weight:800}
@media(max-width:760px){.frl-safe{grid-template-columns:1fr}.frl-panel{padding:16px}}
</style>
