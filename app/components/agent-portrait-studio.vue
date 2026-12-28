<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

// Pick an agent's portrait from the gallery, or make a new one through the
// Kind Robots art queue (Krea 2). Everyone draws from their daily free images,
// then paid tokens; an admin pays and gets the tokens back straight away.
type QuotaMode = 'ADMIN_REFUNDED' | 'RESOURCE_FREE' | 'FREE_QUOTA' | 'DEFERRED_FREE' | 'PAID_TOKENS'
type EnqueueResponse = {
  success: boolean
  message: string
  data?: { jobId: number; status: string; quotaMode: QuotaMode; tokens: { charged: number; refunded?: number } }
}
type JobResponse = { success: boolean; data?: { job: { id: number; status: string; artImageId: number | null; error: string | null } } }

const props = defineProps<{ name: string; current: string; saving?: boolean }>()
const emit = defineEmits<{ choose: [url: string]; close: [] }>()
const { public: config } = useRuntimeConfig()

const tab = ref<'gallery' | 'create'>('gallery')
const picked = ref(props.current)
watch(() => props.current, (value) => { picked.value = value })

const prompt = ref(`Square portrait of ${props.name}, a friendly AI helper working for the public good, one face centered, colorful painted illustration, clean background, no text.`)
const submitting = ref(false)
const jobId = ref<number | null>(null)
const jobStatus = ref('')
const jobError = ref('')
const message = ref('')
const charged = ref<number | null>(null)
const refunded = ref(0)
const quotaMode = ref<QuotaMode | null>(null)
const resultUrl = ref('')
const spendRefresh = ref(0)
let pollTimer: ReturnType<typeof setTimeout> | null = null

const running = computed(() => !!jobId.value && !['DONE', 'FAILED', 'CANCELLED'].includes(jobStatus.value))
const costLine = computed(() => {
  if (charged.value === null) return ''
  if (refunded.value) return `This portrait cost ${charged.value} tokens, and all ${refunded.value} came back to you as an admin.`
  if (charged.value > 0) return `This portrait cost ${charged.value} tokens.`
  return 'This portrait used one of your free daily images. No tokens were spent.'
})

function errorText(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const value = error as { data?: { message?: string }; message?: string }
    return value.data?.message || value.message || fallback
  }
  return fallback
}

async function poll(id: number) {
  if (pollTimer) clearTimeout(pollTimer)
  try {
    const result = await $fetch<JobResponse>(`/api/generate/jobs/${id}`)
    if (result.success && result.data) {
      jobStatus.value = result.data.job.status
      jobError.value = result.data.job.error ?? ''
      if (result.data.job.status === 'DONE' && result.data.job.artImageId) {
        resultUrl.value = new URL(`/api/art/images/${result.data.job.artImageId}/file`, config.kindRobotsUrl).href
        picked.value = resultUrl.value
        spendRefresh.value++
      }
    }
  } catch (error) {
    jobError.value = errorText(error, 'Could not refresh the art queue.')
  }
  if (running.value) pollTimer = setTimeout(() => void poll(id), 3000)
}

async function generate() {
  const value = prompt.value.trim()
  if (submitting.value || running.value || !value) return
  submitting.value = true
  jobError.value = ''
  message.value = ''
  resultUrl.value = ''
  charged.value = null
  refunded.value = 0
  try {
    const result = await $fetch<EnqueueResponse>('/api/generate/krea2/enqueue', {
      method: 'POST',
      // Portraits are shown on public profiles, so they are public and not mature.
      body: { prompt: value, isPublic: true, isMature: false, width: 1024, height: 1024 },
    })
    if (!result.success || !result.data) throw new Error(result.message || 'Generation failed.')
    message.value = result.message
    quotaMode.value = result.data.quotaMode
    charged.value = result.data.tokens.charged
    refunded.value = result.data.tokens.refunded ?? 0
    jobId.value = result.data.jobId
    jobStatus.value = result.data.status
    spendRefresh.value++
    await poll(result.data.jobId)
  } catch (error) {
    jobError.value = errorText(error, 'Could not queue the portrait.')
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => { if (pollTimer) clearTimeout(pollTimer) })
</script>

<template>
  <section class="studio" aria-labelledby="studio-heading" data-testid="portrait-studio">
    <header class="studio-head">
      <h3 id="studio-heading">Portrait for {{ name }}</h3>
      <button type="button" class="ghost" @click="emit('close')">Close</button>
    </header>
    <div class="tabs" role="tablist">
      <button type="button" role="tab" :aria-selected="tab === 'gallery'" @click="tab = 'gallery'">Gallery</button>
      <button type="button" role="tab" :aria-selected="tab === 'create'" @click="tab = 'create'">Make a new one</button>
    </div>

    <div v-show="tab === 'gallery'" class="pane">
      <AgentAvatarPicker v-model="picked" />
    </div>

    <div v-show="tab === 'create'" class="pane create">
      <ArtSpendMeter :refresh-key="spendRefresh" />
      <label class="prompt">
        <span>Describe the portrait</span>
        <textarea v-model="prompt" rows="4" maxlength="4000" />
      </label>
      <button type="button" class="primary" :disabled="submitting || running || !prompt.trim()" @click="generate">
        {{ submitting ? 'Sending to the art queue…' : running ? 'Painting…' : 'Make this portrait' }}
      </button>
      <p class="fine">Each person gets free images every day, shared with their agents. After that, art uses paid tokens.</p>
      <div v-if="jobId" class="job" role="status">
        <img v-if="resultUrl" :src="resultUrl" alt="New portrait" width="160" height="160" />
        <div v-else class="job-wait" aria-hidden="true">✦</div>
        <div>
          <strong>{{ resultUrl ? 'Your new portrait is ready.' : jobStatus === 'FAILED' || jobStatus === 'CANCELLED' ? 'This portrait stopped.' : quotaMode === 'DEFERRED_FREE' ? 'Waiting for a free spot in the art queue.' : 'In the art queue…' }}</strong>
          <p v-if="costLine" data-testid="portrait-cost">{{ costLine }}</p>
          <p v-else-if="message">{{ message }}</p>
        </div>
      </div>
    </div>

    <p v-if="jobError" class="error" role="alert">{{ jobError }}</p>
    <footer class="studio-foot">
      <img :src="picked" alt="" width="56" height="56" />
      <span>{{ picked === current ? 'Current portrait' : 'New portrait selected' }}</span>
      <button type="button" class="primary" :disabled="saving || !picked || picked === current" @click="emit('choose', picked)">
        {{ saving ? 'Saving…' : 'Use this portrait' }}
      </button>
    </footer>
  </section>
</template>

<style scoped>
.studio{display:grid;gap:12px;min-width:0}
.studio-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.studio-head h3{margin:0;font-size:1.15rem}
.tabs{display:flex;gap:4px;padding:4px;border-radius:999px;background:var(--tint)}.tabs button{flex:1;min-height:38px;border:0;border-radius:999px;background:transparent;color:var(--accent);font:inherit;font-weight:800;cursor:pointer}.tabs button[aria-selected=true]{background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink);box-shadow:0 4px 12px rgba(150, 50, 90, 0.2)}
.pane{min-width:0}.create{display:grid;gap:10px}
.prompt{display:grid;gap:5px;font-weight:800}.prompt textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid var(--line-strong);border-radius:12px;font:inherit;font-weight:400;resize:vertical}
.fine{margin:0;color:var(--muted);font-size:0.8rem}
.job{display:flex;gap:12px;align-items:center;padding:10px;border-radius:14px;background:var(--tint)}.job img{width:96px;height:96px;object-fit:cover;border-radius:14px}.job p{margin:4px 0 0;font-size:.85rem}
.job-wait{display:grid;place-items:center;width:96px;height:96px;flex:0 0 auto;border-radius:14px;background:linear-gradient(145deg,#e4f4ff,var(--tint));color:var(--accent);font-size:1.8rem;animation:pulse 1.6s ease-in-out infinite}
@keyframes pulse{50%{opacity:.55}}
.studio-foot{display:flex;align-items:center;gap:10px;padding-top:10px;border-top:1px solid var(--line)}.studio-foot img{width:48px;height:48px;object-fit:cover;border-radius:12px}.studio-foot span{flex:1;font-size:.85rem;color:var(--accent);font-weight:700}
.primary,.ghost{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:8px 14px;border-radius:10px;font:inherit;font-weight:800;cursor:pointer}
.primary{border:0;background:linear-gradient(120deg,var(--tone),var(--tone-2));color:var(--ink)}.ghost{border:1px solid var(--line-strong);background:#fff;color:var(--accent)}
button:disabled{opacity:.56;cursor:not-allowed}.error{margin:0;color:#8a2943}
@media (prefers-reduced-motion: reduce){.job-wait{animation:none}}
</style>
