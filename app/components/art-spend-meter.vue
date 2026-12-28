<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

// Shows what art costs this person: free daily images left, and tokens spent
// (and refunded) on art in the last 30 days. Display only.
type Quota = { perHumanDaily: number; userUsed: number; userRemaining: number; resetsAt: string }
type Spend = {
  windowDays: number
  charged: number
  refunded: number
  net: number
  images: number
  recent: { id: number; createdAt: string; amount: number; kind: 'charge' | 'refund' }[]
}

const props = defineProps<{ refreshKey?: number }>()
const quota = ref<Quota | null>(null)
const spend = ref<Spend | null>(null)
const spendUnavailable = ref(false)

const usedPercent = computed(() => {
  if (!quota.value?.perHumanDaily) return 0
  return Math.min(100, Math.round((quota.value.userUsed / quota.value.perHumanDaily) * 100))
})

async function load() {
  const [quotaResult, spendResult] = await Promise.allSettled([
    $fetch<{ success: boolean; quota?: Quota }>('/api/generate/krea2/quota'),
    $fetch<{ success: boolean; spend?: Spend }>('/api/generate/krea2/spend'),
  ])
  if (quotaResult.status === 'fulfilled' && quotaResult.value.success && quotaResult.value.quota) {
    quota.value = quotaResult.value.quota
  }
  if (spendResult.status === 'fulfilled' && spendResult.value.success && spendResult.value.spend) {
    spend.value = spendResult.value.spend
    spendUnavailable.value = false
  } else {
    spendUnavailable.value = true
  }
}

function when(value: string) {
  return new Date(value).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

onMounted(() => void load())
watch(() => props.refreshKey, () => void load())
</script>

<template>
  <section class="spend" aria-label="Art allowance and token spend" data-testid="art-spend-meter">
    <div class="tile">
      <strong>{{ quota ? quota.userRemaining : '–' }}</strong>
      <span>free images left today</span>
      <div class="meter" aria-hidden="true"><span :style="{ width: `${usedPercent}%` }" /></div>
      <small v-if="quota">{{ quota.userUsed }} of {{ quota.perHumanDaily }} used</small>
    </div>
    <div class="tile">
      <strong>{{ spend ? spend.net : '–' }}</strong>
      <span>tokens spent on art, {{ spend?.windowDays ?? 30 }} days</span>
      <small v-if="spend && spend.refunded">{{ spend.charged }} paid, {{ spend.refunded }} refunded</small>
      <small v-else-if="spend">{{ spend.images }} paid image{{ spend.images === 1 ? '' : 's' }}</small>
      <small v-else-if="spendUnavailable">Token history isn’t available yet.</small>
    </div>
    <ul v-if="spend?.recent.length" class="recent">
      <li v-for="row in spend.recent" :key="row.id" :class="row.kind">
        <span>{{ row.kind === 'refund' ? 'Refund' : 'Art' }} · {{ when(row.createdAt) }}</span>
        <strong>{{ row.amount > 0 ? '+' : '' }}{{ row.amount }}</strong>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.spend{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tile{display:grid;gap:2px;padding:10px 12px;border-radius:14px;background:linear-gradient(145deg,var(--tint),#fdf3fb);border:1px solid var(--line-strong)}
.tile strong{font-size:1.6rem;line-height:1;color:var(--ink)}.tile span{font-size:0.8rem;font-weight:800;color:var(--muted)}.tile small{font-size:0.8rem;color:var(--muted)}
.meter{height:6px;margin:4px 0 2px;border-radius:999px;background:var(--tint);overflow:hidden}.meter span{display:block;height:100%;background:linear-gradient(90deg,#76c6ff,var(--tone))}
.recent{grid-column:1/-1;display:grid;gap:2px;margin:0;padding:0;list-style:none;font-size:0.8rem;max-height:120px;overflow-y:auto}
.recent li{display:flex;justify-content:space-between;padding:3px 6px;border-radius:6px;background:var(--tint)}.recent li.refund strong{color:#3c7d4f}.recent li.charge strong{color:#8a3d55}
</style>
