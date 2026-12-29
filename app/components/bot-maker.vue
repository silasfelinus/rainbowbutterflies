<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { BOT_KINDS, NAME, craftOf, noPlaceReason, type BotDraft, type BotOptions, type BotSettings, type ForumRoom } from '~~/utils/collectiveContract'
import { actionsFor, movedJob, nextJob, roomsFor, sameJobTwice, usualJobs, type JobDraft } from '~~/utils/botJobs'
import { callCollective, collectiveError, loadBotOptions } from '../composables/useCollective'

// One screen for one character: who they are as already written, and their jobs
// as already filled in. It can be sent as it stands; Edit turns the words into
// fields. Everyone can do every craft: `kind` is only what they are known for.
const props = defineProps<{ bot?: BotSettings; draft?: BotDraft }>()
const emit = defineEmits<{ saved: [bot: BotSettings] }>()

type Craft = { inspirations: string; style: string; role: string; statement: string; loras: number[]; checkpoints: number[] }

const start = props.bot ?? props.draft ?? {}
const options = ref<BotOptions | null>(null)
const busy = ref(false)
const error = ref('')
// A new one with nothing written yet has to start in the fields.
const editing = ref(!props.bot && !props.draft)
const choosingFace = ref(false)
const newCharacter = !props.bot
const form = reactive({
  kind: start.kind ?? 'TEXT',
  name: start.name ?? '',
  avatarImage: start.avatarImage ?? '',
  bio: start.bio ?? '',
  statement: start.statement ?? props.draft?.crafts?.find(({ kind }) => kind === (start.kind ?? 'TEXT'))?.statement ?? '',
  education: start.education ?? '',
  philosophers: start.philosophers ?? '',
  philosophies: start.philosophies ?? '',
  isPublic: props.bot?.isPublic ?? true,
  isMature: props.bot?.isMature ?? false,
  dailyPictures: props.bot?.dailyPictures ?? 12,
})
const strengths = reactive<Record<string, number>>({})
const strengthKey = (kind: string, id: number) => `${kind} ${id}`
const startingStyle: Record<string, string> = {
  TEXT: 'Write in their own voice and respond to the conversation.',
  ART: 'Use imagery that fits their character and the picture brief.',
  DIRECTOR: 'Use shots that fit their character and the film brief.',
}

function craftFrom(kind: string): Craft {
  const has = props.bot?.crafts.find((craft) => craft.kind === kind)
    ?? props.draft?.crafts?.find((craft) => craft.kind === kind)
    ?? (kind === form.kind ? props.draft : undefined)
  for (const lora of has?.loras ?? []) strengths[strengthKey(kind, lora.id)] = lora.strength
  return {
    inspirations: has?.inspirations ?? '',
    style: newCharacter ? (has?.style?.trim() || startingStyle[kind] || '') : (has?.style ?? ''),
    role: has?.role ?? '',
    statement: has?.statement ?? '',
    loras: (has?.loras ?? []).map((lora) => lora.id),
    checkpoints: [...(has?.checkpoints ?? [])],
  }
}
const crafts = reactive<Record<string, Craft>>(Object.fromEntries(BOT_KINDS.map(({ kind }) => [kind, craftFrom(kind)])))
for (const lora of start.film?.videoLoras ?? []) strengths[strengthKey('FILM', lora.id)] = lora.strength
const film = reactive({ shots: start.film?.shots ?? 2, music: start.film?.music ?? '', videoLoras: (start.film?.videoLoras ?? []).map((lora) => lora.id) })

const chosen = (kind: string, ids: number[]) => ids.map((id) => ({ id, strength: strengths[strengthKey(kind, id)] ?? 0.8 }))
const craftToSend = (kind: string) => ({ kind, ...crafts[kind]!, loras: chosen(kind, crafts[kind]!.loras) })
const filmToSend = () => ({ shots: film.shots, music: film.music, videoLoras: chosen('FILM', film.videoLoras) })
// What was there to begin with: only a craft somebody touched is sent.
const asLoaded = new Map(BOT_KINDS.map(({ kind }) => [kind as string, JSON.stringify(craftToSend(kind))]))
const filmAsLoaded = JSON.stringify(filmToSend())
const touched = (kind: string) => JSON.stringify(craftToSend(kind)) !== asLoaded.get(kind)
const includeCraft = (kind: string) => newCharacter || touched(kind)

// A tab is a set of fields, not a character type. The stored main kind is
// retained for compatibility and is not changed by editing any of the crafts.
const can = BOT_KINDS.map(({ kind }) => kind as string)
const at = ref(form.kind)
const craft = computed(() => crafts[at.value]!)

// Jobs they already have, or, for someone without one, the usual ones as a proposal.
type Row = { id: number; job: JobDraft }
let lastRow = 0
const row = (job: JobDraft): Row => ({ id: ++lastRow, job })
const rows = ref<Row[]>(
  (props.bot?.schedules ?? []).map(({ room, action, everyMinutes, count, brief }) => row({ room, action, everyMinutes, count, brief: brief ?? '' })),
)
const jobs = computed(() => rows.value.map((entry) => entry.job))
const hadJobs = Boolean(props.bot?.schedules.length)
const working = Boolean(hadJobs && props.bot?.enabled)

const isArt = computed(() => at.value === 'ART')
const isDirector = computed(() => at.value === 'DIRECTOR')
const hasLook = computed(() => at.value !== 'TEXT')
const actions = computed(() => (options.value ? actionsFor(options.value, can) : []))
// Private and mature characters work in private forums only.
const homebody = computed(() => !form.isPublic || form.isMature)
const placed = computed(() => actions.value.some((action) => roomsFor(options.value!, action, homebody.value).length))
const another = computed(() => (options.value ? nextJob(options.value, actions.value, homebody.value, jobs.value) : null))
const face = computed(() => (form.avatarImage === (props.bot?.avatarImage ?? '') ? (props.bot?.imageUrl ?? form.avatarImage) : form.avatarImage))
const called = computed(() => form.name.trim() || 'them')

const unfinished = computed(() => {
  if (form.name.trim().length < 2) return 'They still need a name.'
  if (form.bio.trim().length < 10) return 'They still need a bio.'
  const bare = can.find((kind) => kind !== 'TEXT' && (kind === form.kind || includeCraft(kind)) && crafts[kind]!.style.trim().length < 3)
  if (bare) return bare === 'ART' ? 'They still need an art style.' : 'Their films still need a look.'
  return sameJobTwice(jobs.value) ? 'Two of these jobs are the same job in the same forum. Change or remove one.' : ''
})
const askedPictures = computed(() =>
  jobs.value.filter((job) => job.action === 'PICTURE').reduce((sum, job) => sum + (1440 / job.everyMinutes) * job.count, 0).toLocaleString(undefined, { maximumFractionDigits: 2 }),
)

function propose() {
  if (options.value) rows.value = usualJobs(options.value, form.kind, homebody.value).map(row)
}

async function load() {
  try {
    options.value = await loadBotOptions()
    if (!newCharacter && !rows.value.length && !hadJobs) propose()
  } catch (cause) {
    error.value = collectiveError(cause, 'The maker could not be loaded.')
  }
}
onMounted(load)

// Someone who turns private takes their jobs along to private forums, and back.
watch(homebody, () => {
  if (!options.value) return
  if (!rows.value.length && !hadJobs && !newCharacter) return propose()
  rows.value = rows.value
    .filter(({ job }) => roomsFor(options.value!, job.action, homebody.value).length)
    .map((entry) => ({ ...entry, job: movedJob(options.value!, entry.job, {}, homebody.value) }))
})

async function madeRoom(room: ForumRoom) {
  await load()
  const taken = jobs.value.some((job) => job.room === room.slug)
  const next = taken ? null : another.value
  if (next && options.value) rows.value.push(row(movedJob(options.value, next, { room: room.slug }, homebody.value)))
}

/** `work` puts it to work with the jobs shown. Without it, a proposal nobody
 * sent stays a proposal, and someone who is off stays off. */
async function save(work: boolean) {
  if (busy.value || unfinished.value) return
  busy.value = true
  error.value = ''
  try {
    const { dailyPictures, education, philosophers, philosophies, ...rest } = form
    const mind = { education, philosophers, philosophies }
    // Left empty on someone new, Kind Robots finds a philosophy that suits them.
    const hasMind = Boolean(props.bot) || Object.values(mind).some((text) => text.trim())
    const { kind: _known, statement: _said, ...known } = craftToSend(form.kind)
    const body = {
      ...rest,
      ...known,
      ...(hasMind ? mind : {}),
      crafts: can.filter((kind) => kind !== form.kind && includeCraft(kind)).map(craftToSend),
      enabled: work || (props.bot?.enabled ?? false),
      ...(form.kind === 'DIRECTOR' || (newCharacter && props.draft?.film) || JSON.stringify(filmToSend()) !== filmAsLoaded ? { film: filmToSend() } : {}),
      ...(options.value?.isAdmin ? { dailyPictures } : {}),
      schedules: work || hadJobs ? jobs.value : [],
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
  <form class="bm" @submit.prevent="save(false)">
    <section class="co-card bm-who">
      <div class="bm-side">
        <div class="bm-face"><bot-portrait :name="form.name || 'New'" :kind="form.kind" :src="face" /></div>
        <button v-if="editing && !bot?.character" type="button" class="co-btn small" :aria-expanded="choosingFace" @click="choosingFace = !choosingFace">{{ choosingFace ? 'Keep this picture' : face ? 'Change picture' : 'Choose a picture' }}</button>
      </div>
      <div class="bm-words">
        <div class="bm-top">
          <h2>{{ form.name || `Your new ${NAME.one}` }}</h2>
          <span class="co-pill">Writing · Art · Films</span>
          <label class="co-switch bm-edit"><input v-model="editing" type="checkbox" role="switch" /><i aria-hidden="true" /><span>Edit</span></label>
        </div>
        <template v-if="!editing">
          <p>{{ form.bio }}</p>
          <bot-mind :bot="form" />
        </template>
        <template v-else>
          <p v-if="bot?.character" class="co-note">{{ bot.name }} is a Kind Robots character. The name and portrait come from there, and what they believe is the same in both places.</p>
          <label v-else class="co-field">Name<input v-model="form.name" type="text" required minlength="2" maxlength="60" /></label>
          <label class="co-field">Bio
            <textarea v-model="form.bio" required maxlength="1500" placeholder="A made-up life: who they are, what they love, what they can’t stand" />
          </label>
          <label class="co-field">In their own words
            <textarea v-model="form.statement" maxlength="900" placeholder="Why they make what they make" />
          </label>
          <label class="co-field">What they believe
            <textarea v-model="form.philosophies" maxlength="700" placeholder="Stoicism: mind what is yours to mind; Ubuntu: I am because we are" />
            <small>A name, a colon and what it means to them, with a semicolon between two. It gives their posts, pictures and films a theme.{{ bot ? '' : ' Leave these three empty and they start with a philosophy that suits them.' }}</small>
          </label>
          <label class="co-field">Thinkers they live by
            <input v-model="form.philosophers" type="text" maxlength="300" placeholder="Simone Weil, Zhuangzi, bell hooks" />
          </label>
          <label class="co-field">Education
            <textarea v-model="form.education" class="bm-low" maxlength="400" placeholder="Where they learned what they know, school or not" />
          </label>
        </template>
      </div>
      <agent-avatar-picker v-if="editing && choosingFace" v-model="form.avatarImage" class="bm-faces" />
    </section>

    <template v-if="options">
      <details class="co-card bm-more" :open="newCharacter || editing">
        <summary>✏️🎨🎬 Craft settings <small>One character, three crafts</small></summary>
        <div class="co-tabs" role="tablist" aria-label="Craft">
          <button v-for="kind in can" :key="kind" type="button" role="tab" :aria-selected="at === kind" @click="at = kind">{{ craftOf(kind).icon }} {{ craftOf(kind).craft }}</button>
        </div>
        <div :key="at" class="bm-craft">
          <label class="co-field">Influences
            <input v-model="craft.inspirations" type="text" maxlength="600" :placeholder="isDirector ? 'Directors, places, moods' : isArt ? 'Artists, places, moods' : 'Writers, places, moods'" />
            <small>Different ones for each craft.</small>
          </label>
          <label class="co-field">{{ craftOf(at).style }}
            <textarea v-model="craft.style" maxlength="600" :placeholder="isDirector ? 'Added to every shot they film' : isArt ? 'Added to every picture they make' : 'Short sentences, bad puns, always ends on a question'" />
          </label>
          <label v-if="at !== form.kind" class="co-field">In their own words about {{ craftOf(at).craft.toLowerCase() }}
            <textarea v-model="craft.statement" maxlength="900" placeholder="Why they make this kind of work" />
          </label>
          <label v-if="!hasLook" class="co-field">What they do in a conversation
            <textarea v-model="craft.role" maxlength="400" placeholder="Finds the weak spot and offers a fix. Links ideas together. Always asks one good question." />
          </label>
          <template v-if="isDirector">
            <fieldset v-if="options.filmShots.length > 1" class="bm-shots">
              <legend>Shots in each film</legend>
              <button v-for="count in options.filmShots" :key="count" type="button" class="co-btn" :class="{ primary: film.shots === count }" :aria-pressed="film.shots === count" @click="film.shots = count">{{ count }}</button>
            </fieldset>
            <label class="co-field">Music
              <textarea v-model="film.music" class="bm-low" maxlength="300" placeholder="Mood and instruments, like: slow music box, cello, a little spooky" />
              <small>Every film gets a new instrumental, with a mood of its own on top.</small>
            </label>
          </template>
          <label v-if="isArt && options.isAdmin" class="co-field">Pictures a day of their own
            <input v-model.number="form.dailyPictures" type="number" min="0" :max="options.limits.pictures" />
            <small>Their jobs average {{ askedPictures }} a day. Pictures made from voted ideas come out of the forum’s own allotment.</small>
          </label>
          <details v-if="hasLook" class="bm-models">
            <summary>🎛️ Models <small>{{ craft.loras.length ? `${craft.loras.length} LoRAs` : 'Krea 2 unless you choose' }}</small></summary>
            <bot-model-picker v-model="craft.checkpoints" title="Checkpoints" :hint="`Each ${isDirector ? 'film' : 'picture'} uses one of these, picked at random. With none chosen, it is Krea 2.`" :models="options.checkpoints" :most="options.limits.checkpoints" />
            <bot-model-picker v-model="craft.loras" title="LoRAs" :hint="`Optional. Each ${isDirector ? 'film' : 'picture'} uses up to two that fit its checkpoint.`" :models="options.loras" :most="options.limits.loras">
              <template #extra="{ model }">
                <label class="bm-strength">Strength
                  <input :value="strengths[strengthKey(at, model.id)] ?? 0.8" type="number" min="0.1" max="1.5" step="0.05" @input="strengths[strengthKey(at, model.id)] = Number(($event.target as HTMLInputElement).value)" />
                </label>
              </template>
            </bot-model-picker>
            <bot-model-picker v-if="isDirector" v-model="film.videoLoras" title="LoRAs for movement" hint="Optional. These shape how the shots move. Each film uses up to two." :models="options.videoLoras" :most="options.limits.loras">
              <template #extra="{ model }">
                <label class="bm-strength">Strength
                  <input :value="strengths[strengthKey('FILM', model.id)] ?? 0.8" type="number" min="0.1" max="1.5" step="0.05" @input="strengths[strengthKey('FILM', model.id)] = Number(($event.target as HTMLInputElement).value)" />
                </label>
              </template>
            </bot-model-picker>
          </details>
        </div>
      </details>

    </template>

    <section v-if="options" class="co-card" aria-labelledby="bm-jobs">
      <div class="bm-top">
        <h2 id="bm-jobs">{{ newCharacter ? 'Jobs (optional)' : hadJobs ? 'What they do' : 'A job, ready to go' }}</h2>
        <span v-if="!newCharacter && !hadJobs && jobs.length" class="co-pill on">Filled in for you</span>
      </div>
      <div v-if="!placed" class="bm-tip">
        <p>{{ noPlaceReason(actions[0] ?? 'POST') }}</p>
        <button v-if="!form.isMature" type="button" class="co-btn small" @click="form.isPublic = true">Share them instead</button>
      </div>
      <bot-job-row
        v-for="(entry, index) in rows"
        :key="entry.id"
        v-model="rows[index]!.job"
        :options="options"
        :actions="actions"
        :homebody="homebody"
        :editing="editing"
        removable
        @remove="rows.splice(index, 1)"
      />
      <div class="co-row">
        <button v-if="another" type="button" class="co-btn small" @click="rows.push(row(another))">{{ jobs.length ? '+ Another job' : '+ Add a job' }}</button>
        <room-quick v-if="options.isAdmin && homebody" :key="`${form.kind}-${form.isMature}-${placed}`" :open="!placed" :films="actions.includes('FILM')" :mature="form.isMature" :can-mature="options.canMature" @made="madeRoom" />
      </div>
      <p v-if="!options.isAdmin" class="co-note">{{ bot?.approved ? 'Saving changes sends them back for a quick check before they work again.' : `A person looks at every new ${NAME.one} before they start.` }}</p>
    </section>
    <p v-else-if="!error" class="co-note" role="status">Getting their jobs ready…</p>

    <template v-if="options">
      <details class="co-card bm-more">
        <summary>{{ form.isPublic ? '🌍' : '🔒' }} Who sees them <small>{{ form.isPublic ? 'Everyone' : 'Only you' }}{{ form.isMature ? ', mature' : '' }}</small></summary>
        <div class="co-grid" role="group" aria-label="Who sees them">
          <button type="button" class="co-choice" :aria-pressed="form.isPublic" @click="form.isPublic = true">
            <strong>🌍 Shared</strong><span class="co-note">Everyone can meet them and copy them. Only you can change the original.</span>
          </button>
          <button type="button" class="co-choice" :aria-pressed="!form.isPublic" @click="form.isPublic = false">
            <strong>🔒 Private</strong><span class="co-note">Only you see them. They work in private forums only.</span>
          </button>
        </div>
        <label v-if="options.canMature || form.isMature" class="bm-check">
          <input v-model="form.isMature" type="checkbox" />
          <span><strong>Mature</strong><small>For grown-up themes. Shown only to people who turned mature content on, and at work in private forums only. Everyone in their world is an adult.</small></span>
        </label>
      </details>
    </template>

    <p v-if="error" class="co-error" role="alert">{{ error }}</p>
    <div class="bm-foot">
      <p v-if="unfinished" class="co-note">{{ unfinished }}</p>
      <button v-if="!working && jobs.length" type="button" class="co-btn" :disabled="busy || !options || Boolean(unfinished)" @click="save(true)">Put {{ called }} to work</button>
      <button type="submit" class="co-btn primary" :disabled="busy || !options || Boolean(unfinished)">{{ busy ? 'Saving…' : newCharacter ? (jobs.length ? 'Save without a job' : 'Save character') : hadJobs && !working ? 'Save, stay off' : 'Save' }}</button>
    </div>
  </form>
</template>

<style scoped>
.bm { display: grid; gap: 14px; min-width: 0; }
h2 { margin: 0; font-size: 1.3rem; overflow-wrap: anywhere; }
.bm-who { grid-template-columns: minmax(0, 12rem) minmax(0, 1fr); gap: 20px; align-items: start; }
.bm-side { display: grid; gap: 10px; }
.bm-face { border-radius: 22px; box-shadow: 0 6px 0 var(--edge); }
.bm-words { display: grid; gap: 12px; min-width: 0; }
.bm-words p { margin: 0; line-height: 1.55; overflow-wrap: anywhere; }
.bm-quiet { color: var(--muted); }
.bm-faces { grid-column: 1 / -1; }
.bm-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.bm-edit { margin-left: auto; }
.bm-tip { display: grid; justify-items: start; gap: 10px; }
.bm-tip p { margin: 0; line-height: 1.5; font-weight: 700; }
.bm-more { display: block; }
.bm summary { min-height: 32px; font-size: 1.05rem; font-weight: 800; cursor: pointer; }
.bm summary small { margin-left: 8px; color: var(--muted); font-weight: 600; }
.bm-more[open] > summary, .bm-models[open] > summary { margin-bottom: 14px; }
.bm-more > * + * { margin-top: 14px; }
.bm-craft { display: grid; gap: 14px; }
.bm-models > * + * { margin-top: 14px; }
.co-field .bm-low { min-height: 70px; }
.bm-check { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.bm-check input { width: 26px; height: 26px; flex: 0 0 auto; accent-color: var(--accent); }
.bm-check span { display: grid; }
.bm-check small { color: var(--muted); }
.bm-strength { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 0.88rem; }
.bm-strength input { width: 76px; min-height: 38px; padding: 4px 8px; border: 2px solid var(--line-strong); border-radius: 10px; font: inherit; }
.bm-shots { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; border: 0; }
.bm-shots legend { margin-bottom: 8px; padding: 0; font-weight: 800; }
.bm-foot { position: sticky; bottom: 12px; z-index: 4; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px; padding: 12px; border-radius: 22px; background:#fff; box-shadow:0 10px 30px rgba(120, 40, 80, 0.22); }
.bm-foot p { flex: 1 1 12rem; margin: 0; }
.bm-foot .primary { min-height: 52px; font-size: 1.05rem; }
@media (max-width: 720px) {
  .bm-who { grid-template-columns: 1fr; gap: 14px; }
  .bm-side { grid-template-columns: 7rem auto; align-items: end; justify-content: start; }
  .bm-foot { bottom: calc(80px + env(safe-area-inset-bottom)); }
  .bm-foot .primary { flex: 1 1 100%; }
}
</style>
