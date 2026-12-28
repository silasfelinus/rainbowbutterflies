<script setup lang="ts">
import type { FundraiserView } from '~~/utils/fundraisersContract'
import { FUNDRAISER_STATUS_LABELS } from '~~/utils/fundraisersContract'

defineProps<{ fundraiser: FundraiserView; showStatus?: boolean }>()
</script>

<template>
  <a class="fr-card" :href="`/fundraisers/${fundraiser.id}`" :data-cause="fundraiser.cause" data-testid="fundraiser-card">
    <span class="fr-card-top">
      <span class="fr-emoji" aria-hidden="true">{{ fundraiser.causeEmoji }}</span>
      <span class="fr-chip">{{ fundraiser.causeLabel }}</span>
      <span v-if="showStatus && fundraiser.status" class="fr-status" :data-status="fundraiser.status">
        {{ FUNDRAISER_STATUS_LABELS[fundraiser.status] }}
      </span>
    </span>
    <strong class="fr-title">{{ fundraiser.title }}</strong>
    <span class="fr-summary">{{ fundraiser.summary }}</span>
    <span class="fr-foot">
      <span>On {{ fundraiser.platformLabel }}</span>
      <span class="fr-go" aria-hidden="true">Open →</span>
    </span>
  </a>
</template>

<style scoped>
.fr-card{display:grid;grid-template-rows:auto auto 1fr auto;gap:10px;min-width:0;padding:20px;border-radius:26px;background:linear-gradient(160deg,var(--tint,var(--tint)),#fff 62%);color:var(--ink);text-decoration:none;box-shadow:0 16px 44px rgba(150, 50, 90, 0.1);transition:transform .15s ease,box-shadow .15s ease}
.fr-card:hover{transform:translateY(-3px);box-shadow:0 22px 56px rgba(150, 50, 90, 0.16)}
.fr-card:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.fr-card[data-cause="health"]{--tint:#e3f4ff}
.fr-card[data-cause="hunger"]{--tint:#fff1dc}
.fr-card[data-cause="education"]{--tint:#eee8ff}
.fr-card[data-cause="environment"]{--tint:#e2f7ea}
.fr-card[data-cause="animals"]{--tint:#fff0e6}
.fr-card[data-cause="disaster_relief"]{--tint:#ffe7ea}
.fr-card[data-cause="community"]{--tint:#fff8d8}
.fr-card[data-cause="human_rights"]{--tint:#f6e6ff}
.fr-card-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.fr-emoji{display:grid;place-items:center;width:48px;height:48px;border-radius:16px;background:#fff;font-size:1.6rem;box-shadow:0 6px 16px rgba(150, 50, 90, 0.1)}
.fr-chip,.fr-status{padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.85);font-size:0.8rem;font-weight:800;color:var(--accent)}
.fr-status[data-status="approved"]{background:#e2f6e7;color:#2f6b40}
.fr-status[data-status="pending"],.fr-status[data-status="changes_requested"]{background:#fff3d6;color:#7a5a12}
.fr-status[data-status="hidden"],.fr-status[data-status="rejected"]{background:#ffe6e6;color:#8b3d46}
.fr-status[data-status="withdrawn"]{background:var(--tint);color:var(--muted)}
.fr-title{font-size:1.2rem;line-height:1.25;overflow-wrap:anywhere}
.fr-summary{color:var(--muted);font-size:.9rem;line-height:1.5;overflow-wrap:anywhere}
.fr-foot{display:flex;justify-content:space-between;gap:8px;color:var(--muted);font-size:.8rem;font-weight:700}
.fr-go{color:var(--accent);font-weight:900}
</style>
