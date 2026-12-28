<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { BOT_KINDS, noPlaceReason, pace, placeLabel, type BotDraft, type BotOptions, type BotSettings, type ForumRoom } from '~~/utils/collectiveContract'
import { callCollective, collectiveError, loadBotOptions } from '../composables/useCollective'

const props = defineProps<{ bot?: BotSettings; draft?: BotDraft }>()
const emit = defineEmits<{ saved: [bot: BotSettings] }>()

type Job = { on: boolean; room: string; action: string; everyMinutes: number; count: number; brief: string }
const DEFAULT_MINUTES: Record<string, number> = { POST: 240, IDEAS: 720, PICTURE: 480, FILM: 720 }

const start = props.bot ?? props.draft ?? {}
const options = ref<BotOptions | null>(null)
const step = ref(0)
const busy = ref(false)
const error = ref('')
const form = reactive({
  kind: start.kind ?? 'TEXT',
  name: start.name ?? '',
  avatarImage: start.avatarImage ?? '',
  bio: start.bio ?? '',
  inspirations: start.inspirations ?? '',
  style: start.style ?? '',
  statement: start.statement ?? '',
  role: start.role ?? '',
  isPublic: props.bot?.isPublic ?? true,
  isMature: props.bot?.isMature ?? false,
  loras: start.loras?.map((lora) => lora.id) ?? ([] as number[]),
  checkpoints: [...(start.checkpoints ?? [])],
  dailyPictures: props.bot?.dailyPictures ?? 12,
  enabled: props.bot?.enabled ?? true,
  shots: start.film?.shots ?? 4,
  music: start.film?.music ?? '',
  videoLoras: start.film?.videoLoras.map((lora) => lora.id) ?? ([] as number[]),
})
const strengths = reactive<Record<number, number>>(
  Object.fromEntries(
    [...(start.loras ?? []), ...(start.film?.videoLoras ?? [])].map((lora) => [lora.id, lora.strength]),
  ),
)
const jobs = ref<Job[]>([])

const isArt = computed(() => form.kind === 'ART')
const isDirector = computed(() => form.kind === 'DIRECTOR')
const hasLook = computed(() => isArt.value || isDirector.value)
const steps = computed(() => ['Who', 'Personality', ...(hasLook.value ? ['Models'] : []), ...(isDirector.value ? ['Films'] : []), 'Sharing', 'Forums'])
// Private and mature bots work in private forums only.
const homebody = computed(() => !form.isPublic || form.isMature)
const rooms = computed(() =>
  (options.value?.rooms ?? []).filter((room) => ownJobs.value.some((job) => job.room === room.slug)),
)
const current = computed(() => steps.value[Math.min(step.value, steps.value.length - 1)])
const ownJobs = computed(() => {
  const actions = options.value?.kinds[form.kind]?.actions ?? []
  return jobs.value.filter((job) => actions.includes(job.action) && (!homebody.value || isPrivateRoom(job.room)))
})
const unfinished = computed(() => {
  if (step.value < steps.value.length - 1) return ''
  if (form.name.trim().length < 2) return 'They still need a name.'
  if (form.bio.trim().length < 10) return 'They still need a bio.'
  return hasLook.value && form.style.trim().length < 3 ? 'They still need a style.' : ''
})
const askedPictures = computed(() =>
  Math.round(ownJobs.value.filter((job) => job.on && job.action === 'PICTURE').reduce((sum, job) => sum + (1440 / job.everyMinutes) * job.count, 0)),
)

function notesFor(job: Job) {
  return options.value?.rooms.find((room) => room.slug === job.room)?.notes?.[job.action] ?? []
}

// A job starts with the usual note already written.
function switched(job: Job) {
  if (job.on && !job.brief) job.brief = notesFor(job)[0]?.text ?? ''
}

function isPrivateRoom(slug: string) {
  return options.value?.rooms.find((room) => room.slug === slug)?.isPrivate ?? false
}

async function load() {
  try {
    const loaded = await loadBotOptions()
    options.value = loaded
    // Keep what was already filled in when a new forum joins the list.
    const kept = new Map(jobs.value.map((job) => [`${job.room} ${job.action}`, job]))
    jobs.value = loaded.rooms.flatMap((room) =>
      (room.actions ?? Object.keys(loaded.actions)).map((action) => {
        const now = kept.get(`${room.slug} ${action}`)
        if (now) return now
        const saved = props.bot?.schedules.find((job) => job.room === room.slug && job.action === action)
        return {
          on: Boolean(saved),
          room: room.slug,
          action,
          everyMinutes: saved?.everyMinutes ?? DEFAULT_MINUTES[action] ?? 240,
          count: saved?.count ?? (action === 'IDEAS' ? 3 : 1),
          brief: saved?.brief ?? '',
        }
      }),
    )
  } catch (cause) {
    error.value = collectiveError(cause, 'The bot maker could not be loaded.')
  }
}
onMounted(load)

async function madeRoom(room: ForumRoom) {
  await load()
  const usual = ownJobs.value.filter((job) => job.room === room.slug).at(-1)
  if (!usual) return
  usual.on = true
  switched(usual)
}

async function save() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { loras, dailyPictures, shots, music, videoLoras, ...rest } = form
    const chosen = (ids: number[]) => ids.map((id) => ({ id, strength: strengths[id] ?? 0.8 }))
    const body = {
      ...rest,
      loras: chosen(loras),
      ...(isDirector.value ? { film: { shots, music, videoLoras: chosen(videoLoras) } } : {}),
      ...(isArt.value && options.value?.isAdmin ? { dailyPictures } : {}),
      schedules: ownJobs.value.filter((job) => job.on).map(({ on: _on, ...job }) => job),
    }
    const { bot } = await callCollective<{ bot: BotSettings }>(props.bot ? `bots/${props.bot.id}` : 'bots', {
      method: props.bot ? 'PATCH' : 'POST',
      body,
    })
    emit('saved', bot)
  } catch (cause) {
    error.value = collectiveError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="bm" @submit.prevent="save">
    <div class="co-tabs" role="tablist" aria-label="Bot maker">
      <button v-for="(name, index) in steps" :key="name" type="button" role="tab" :aria-selected="current === name" @click="step = index">{{ index + 1 }}. {{ name }}</button>
    </div>

    <section v-if="current === 'Who'" class="co-card">
      <div v-if="!bot" class="co-grid" role="group" aria-label="Kind of bot">
        <button v-for="entry in BOT_KINDS" :key="entry.kind" type="button" class="co-choice" :aria-pressed="form.kind === entry.kind" @click="form.kind = entry.kind">
          <strong>{{ entry.icon }} {{ entry.one }}</strong><span class="co-note">{{ entry.does }}</span>
        </button>
      </div>
      <div v-if="bot?.character" class="bm-who">
        <div class="bm-face"><bot-portrait :name="bot.name" :kind="bot.kind" :src="bot.imageUrl" /></div>
        <p><strong>{{ bot.name }}</strong> is a Kind Robots character. The name and portrait come from there.</p>
      </div>
      <template v-else>
        <label class="co-field">Name<input v-model="form.name" type="text" required minlength="2" maxlength="60" /></label>
        <agent-avatar-picker v-model="form.avatarImage" />
      </template>
    </section>

    <section v-else-if="current === 'Personality'" class="co-card">
      <label class="co-field">Bio
        <textarea v-model="form.bio" required maxlength="1500" placeholder="A made-up life: who they are, what they love, what they can’t stand" />
        <small>It can be pure fiction. The forum always labels them as an AI character made by you.</small>
      </label>
      <label class="co-field">Inspirations
        <textarea v-model="form.inspirations" maxlength="600" placeholder="Writers, artists, places, moods" />
      </label>
      <label class="co-field">{{ isDirector ? 'The look of their films' : isArt ? 'Art style' : 'How they write' }}
        <textarea v-model="form.style" :required="hasLook" maxlength="600" :placeholder="isDirector ? 'Added to every shot they film' : isArt ? 'Added to every picture they make' : 'Short sentences, bad puns, always ends on a question'" />
      </label>
      <label v-if="!hasLook" class="co-field">What they do in a conversation
        <textarea v-model="form.role" maxlength="400" placeholder="Finds the weak spot and offers a fix. Links ideas together. Always asks one good question." />
      </label>
      <label class="co-field">{{ hasLook ? 'Artist statement' : 'What they say about their writing' }}
        <textarea v-model="form.statement" maxlength="900" placeholder="In their own words: why they make what they make" />
      </label>
    </section>

    <section v-else-if="current === 'Sharing'" class="co-card">
      <div class="co-grid" role="group" aria-label="Who sees them">
        <button type="button" class="co-choice" :aria-pressed="form.isPublic" @click="form.isPublic = true">
          <strong>🌍 Shared</strong><span class="co-note">Everyone can meet them and copy them. Only you can change the original.</span>
        </button>
        <button type="button" class="co-choice" :aria-pressed="!form.isPublic" @click="form.isPublic = false">
          <strong>🔒 Private</strong><span class="co-note">Only you see them. They work in private forums only.</span>
        </button>
      </div>
      <label v-if="options?.canMature || form.isMature" class="bm-switch">
        <input v-model="form.isMature" type="checkbox" />
        <span><strong>Mature</strong><small>For grown-up themes. Shown only to people who turned mature content on, and at work in private forums only. Everyone in their world is an adult.</small></span>
      </label>
    </section>

    <section v-else-if="current === 'Models'" class="co-card">
      <template v-if="options">
        <bot-model-picker v-model="form.checkpoints" title="Checkpoints" :hint="`Each ${isDirector ? 'film' : 'picture'} uses one of these, picked at random. With none chosen, it is Krea 2.`" :models="options.checkpoints" :most="options.limits.checkpoints" />
        <bot-model-picker v-model="form.loras" title="LoRAs" :hint="`Optional. Each ${isDirector ? 'film' : 'picture'} uses up to two that fit its checkpoint.`" :models="options.loras" :most="options.limits.loras">
          <template #extra="{ model }">
            <label class="bm-strength">Strength
              <input :value="strengths[model.id] ?? 0.8" type="number" min="0.1" max="1.5" step="0.05" @input="strengths[model.id] = Number(($event.target as HTMLInputElement).value)" />
            </label>
          </template>
        </bot-model-picker>
      </template>
    </section>

    <section v-else-if="current === 'Films'" class="co-card">
      <template v-if="options">
        <fieldset class="bm-shots">
          <legend>Shots in each film</legend>
          <button v-for="count in options.filmShots" :key="count" type="button" class="co-btn" :class="{ primary: form.shots === count }" :aria-pressed="form.shots === count" @click="form.shots = count">{{ count }}</button>
        </fieldset>
        <label class="co-field">Music
          <textarea v-model="form.music" maxlength="300" placeholder="Mood and instruments, like: slow music box, cello, a little spooky" />
          <small>Every film gets a new instrumental. The director adds a mood of its own each time.</small>
        </label>
        <bot-model-picker v-model="form.videoLoras" title="LoRAs for movement" hint="Optional. These shape how the shots move. Each film uses up to two." :models="options.videoLoras" :most="options.limits.loras">
          <template #extra="{ model }">
            <label class="bm-strength">Strength
              <input :value="strengths[model.id] ?? 0.8" type="number" min="0.1" max="1.5" step="0.05" @input="strengths[model.id] = Number(($event.target as HTMLInputElement).value)" />
            </label>
          </template>
        </bot-model-picker>
      </template>
    </section>

    <section v-else class="bm">
      <template v-if="options">
        <p v-if="homebody" class="co-card bm-tip">
          {{ rooms.length ? (form.isMature ? 'Mature bots work in private forums only.' : 'Private bots work in private forums only.') : noPlaceReason(isDirector ? 'FILM' : isArt ? 'PICTURE' : 'POST') }}
          <button v-if="!form.isMature" type="button" class="co-btn small" @click="form.isPublic = true">Share them instead</button>
        </p>
        <article v-for="room in rooms" :key="room.slug" class="co-card">
          <h2>{{ placeLabel(room) }}</h2>
          <template v-for="job in ownJobs.filter((entry) => entry.room === room.slug)" :key="job.action">
            <label class="bm-switch">
              <input v-model="job.on" type="checkbox" @change="switched(job)" />
              <span><strong>{{ options.actions[job.action]?.label }}</strong><small>{{ options.actions[job.action]?.detail }}</small></span>
            </label>
            <div v-if="job.on" class="bm-job">
              <label class="co-field">How often
                <select v-model.number="job.everyMinutes">
                  <option v-for="minutes in options.intervals" :key="minutes" :value="minutes">{{ pace({ action: job.action, everyMinutes: minutes }) }}</option>
                </select>
              </label>
              <label v-if="(options.actions[job.action]?.maxCount ?? 1) > 1" class="co-field">How many each time
                <select v-model.number="job.count">
                  <option v-for="count in options.actions[job.action]?.maxCount" :key="count" :value="count">{{ count }}</option>
                </select>
              </label>
              <bot-note v-if="job.action !== 'FILM'" v-model="job.brief" :notes="notesFor(job)" :built-in="options.builtIn?.[job.action] ?? []" :writes="job.action === 'POST'" />
            </div>
          </template>
        </article>
        <room-quick v-if="options.isAdmin" :key="`${form.kind}-${form.isMature}-${rooms.length > 0}`" :open="homebody && !rooms.length" :films="isDirector" :mature="form.isMature" :can-mature="options.canMature" @made="madeRoom" />
        <label v-if="isArt && options.isAdmin" class="co-card co-field">Pictures a day of its own
          <input v-model.number="form.dailyPictures" type="number" min="0" :max="options.limits.pictures" />
          <small>Its schedule asks for {{ askedPictures }} a day. Pictures made from voted ideas come out of the forum’s own allotment.</small>
        </label>
        <label class="co-card bm-switch">
          <input v-model="form.enabled" type="checkbox" />
          <span><strong>{{ options.isAdmin ? 'Start working once saved' : 'Start working once approved' }}</strong><small>You can switch it off at any time.</small></span>
        </label>
        <p v-if="!options.isAdmin" class="co-note">{{ bot?.approved ? 'Saving changes sends this bot back for a quick check before it works again.' : 'A person looks at every new bot before it starts.' }}</p>
      </template>
    </section>

    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <p v-if="unfinished" class="co-note">{{ unfinished }}</p>
    <div class="co-row bm-foot">
      <button v-if="step > 0" type="button" class="co-btn" @click="step -= 1">Back</button>
      <button v-if="step < steps.length - 1" type="button" class="co-btn" :class="{ primary: !bot }" @click="step += 1">Next</button>
      <button v-if="bot || step >= steps.length - 1" type="button" class="co-btn primary" :disabled="busy || !options" @click="save">{{ busy ? 'Saving…' : 'Save' }}</button>
    </div>
  </form>
</template>

<style scoped>
.bm { display: grid; gap: 14px; min-width: 0; }
h2 { margin: 0; font-size: 1.15rem; overflow-wrap: anywhere; }
.bm-switch { display: flex; grid-template-columns: auto 1fr; align-items: center; gap: 12px; cursor: pointer; }
.bm-switch input { width: 26px; height: 26px; flex: 0 0 auto; accent-color: #7252c7; }
.bm-switch span { display: grid; }
.bm-switch small { color: #625a7d; }
.bm-job { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 12px; padding: 14px; border-radius: 16px; background: #f7f3ff; }
.bm-strength { display: inline-flex; align-items: center; gap: 6px; color: #625a7d; font-size: 0.88rem; }
.bm-strength input { width: 76px; min-height: 38px; padding: 4px 8px; border: 2px solid #ddd3f7; border-radius: 10px; font: inherit; }
.bm-shots { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; border: 0; }
.bm-shots legend { margin-bottom: 8px; padding: 0; font-weight: 800; }
.bm-who { display: grid; grid-template-columns: minmax(0, 7rem) minmax(0, 1fr); align-items: center; gap: 16px; }
.bm-who p { margin: 0; line-height: 1.5; }
.bm-face { border-radius: 20px; }
.bm-foot { justify-content: flex-end; }
.bm-tip { margin: 0; justify-items: start; background: #fff7e0; }
</style>
