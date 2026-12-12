import { computed, onMounted, ref, watch, type Ref } from 'vue'
import type {
  MissionPitchEventType,
  MissionPitchTally,
} from '~~/utils/missionMetricsContract'

export type MalariaVote = 'up' | 'down'

const VOTES_KEY = 'rb_pitch_votes'

function readVotes(): Record<string, MalariaVote> {
  try {
    const parsed = JSON.parse(localStorage.getItem(VOTES_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeVotes(votes: Record<string, MalariaVote>) {
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(votes))
  } catch {}
}

// One vote per vibe per browser, kept only in this browser. Kind Robots gets
// plain "+1 up" or "-1 up" counts with no id, so a vote can't be traced back.
export function useMalariaVotes(slug: Ref<string>) {
  const nuxtApp = useNuxtApp()
  const quests = useRainbowQuests()
  const tallies = ref<MissionPitchTally[] | null>(null)
  const myVote = ref<MalariaVote | null>(null)
  const thanks = ref(false)

  const tally = computed(
    () => tallies.value?.find((row) => row.pitch === slug.value) ?? null,
  )
  const up = computed(() => tally.value?.up ?? 0)
  const down = computed(() => tally.value?.down ?? 0)
  const shares = computed(() => tally.value?.shares ?? 0)
  const countsReady = computed(() => tallies.value !== null)

  async function load() {
    try {
      const response = await $fetch<{
        success: boolean
        data: { pitches: MissionPitchTally[] } | null
      }>('/api/mission/pitches')
      if (response.success && response.data) tallies.value = response.data.pitches
    } catch {
      tallies.value = null
    }
  }

  function bump(field: 'up' | 'down', by: number) {
    if (!tallies.value) return
    let row = tallies.value.find((item) => item.pitch === slug.value)
    if (!row) {
      row = { pitch: slug.value, up: 0, down: 0, shares: 0, sharesByChannel: [] }
      tallies.value.push(row)
    }
    row[field] = Math.max(0, row[field] + by)
  }

  function send(event: MissionPitchEventType) {
    nuxtApp.$missionPitchEvent?.(event, slug.value)
  }

  function vote(choice: MalariaVote) {
    const previous = myVote.value
    if (previous) {
      send(previous === 'up' ? 'pitch_upvote_undo' : 'pitch_downvote_undo')
      bump(previous, -1)
    }

    const next = previous === choice ? null : choice
    if (next) {
      send(next === 'up' ? 'pitch_upvote' : 'pitch_downvote')
      bump(next, 1)
      if (!previous) quests.record('pitch-vote')
    }

    myVote.value = next
    const votes = readVotes()
    if (next) votes[slug.value] = next
    else delete votes[slug.value]
    writeVotes(votes)
    thanks.value = Boolean(next)
  }

  function syncMine() {
    myVote.value = readVotes()[slug.value] ?? null
    thanks.value = false
  }

  onMounted(() => {
    syncMine()
    void load()
  })
  watch(slug, syncMine)

  return { up, down, shares, countsReady, myVote, thanks, vote }
}
