import { computed } from 'vue'
import {
  claimQuest,
  emptyQuestState,
  msUntilQuestReset,
  questBoard,
  questDayKey,
  readQuestState,
  recordEvergreenReceipt,
  recordQuestMetric,
} from '~~/utils/quests/engine'
import type { QuestState } from '~~/utils/quests/types'
import {
  badgeBoard,
  rainbowQuestBook,
  type QuestMetric,
} from '~~/utils/rainbowQuests'

// Quests and badges are kept in this browser only. Nothing is sent anywhere,
// so they work signed in or not, and clearing site data starts them over.
const STATE_KEY = 'rb_quests'
const ONCE_KEY = 'rb_quest_once'
const BADGES_KEY = 'rb_badges'

export type QuestToast = { id: number; icon: string; title: string; detail: string; href: string }

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

let toastId = 0

export function useRainbowQuests() {
  const state = useState<QuestState>('rb-quest-state', () => emptyQuestState(new Date()))
  const loaded = useState('rb-quest-loaded', () => false)
  const now = useState('rb-quest-now', () => Date.now())
  const earnedOn = useState<Record<string, string>>('rb-badges-earned', () => ({}))
  const toasts = useState<QuestToast[]>('rb-quest-toasts', () => [])

  function load() {
    if (!import.meta.client || loaded.value) return
    const at = new Date()
    state.value = readQuestState(read<unknown>(STATE_KEY, null), at)
    earnedOn.value = read<Record<string, string>>(BADGES_KEY, {})
    now.value = at.getTime()
    loaded.value = true
  }

  const board = computed(() => questBoard(rainbowQuestBook, state.value, new Date(now.value)))
  const daily = computed(() => board.value.filter(row => row.cadence === 'daily'))
  const weekly = computed(() => board.value.filter(row => row.cadence === 'weekly'))
  const evergreen = computed(() => board.value.filter(row => row.cadence === 'evergreen'))
  const readyToClaim = computed(() => board.value.filter(row => row.complete && !row.claimed).length)
  const badges = computed(() => badgeBoard(state.value))
  const stars = computed(() => state.value.stars)

  function toast(entry: Omit<QuestToast, 'id'>) {
    const id = ++toastId
    toasts.value = [...toasts.value.slice(-2), { ...entry, id }]
    setTimeout(() => dismiss(id), 5200)
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter(item => item.id !== id)
  }

  // Saves the new state and tells the visitor about anything it just finished.
  function commit(next: QuestState) {
    if (next === state.value) return
    const at = new Date()
    const before = questBoard(rainbowQuestBook, state.value, at)
    const after = questBoard(rainbowQuestBook, next, at)
    state.value = next
    now.value = at.getTime()
    write(STATE_KEY, next)

    for (const row of after) {
      const was = before.find(item => item.quest.id === row.quest.id)
      if (row.complete && !row.claimed && !was?.complete)
        toast({ icon: '🎉', title: 'Quest complete', detail: row.quest.title, href: '/play/quests' })
    }

    const earned = { ...earnedOn.value }
    let changed = false
    for (const row of badgeBoard(next)) {
      if (row.earned && !earned[row.badge.id]) {
        earned[row.badge.id] = questDayKey(at)
        changed = true
        toast({ icon: row.badge.icon, title: 'Badge earned', detail: row.badge.title, href: '/play/achievements' })
      }
    }
    if (changed) {
      earnedOn.value = earned
      write(BADGES_KEY, earned)
    }
  }

  function record(metric: QuestMetric, amount = 1) {
    load()
    if (!loaded.value) return
    commit(recordQuestMetric(state.value, metric, amount, new Date()))
  }

  /** Counts a metric at most once per Pacific day for the given key. */
  function recordOncePerDay(metric: QuestMetric, key: string = metric) {
    load()
    if (!loaded.value) return
    const today = questDayKey(new Date())
    const once = read<{ day: string; keys: string[] }>(ONCE_KEY, { day: today, keys: [] })
    const keys = once.day === today && Array.isArray(once.keys) ? once.keys : []
    const tag = `${metric}:${key}`
    if (keys.includes(tag)) return
    write(ONCE_KEY, { day: today, keys: [...keys, tag].slice(-300) })
    record(metric)
  }

  /** Counts something new for good, once ever (a vibe or cabinet tried). */
  function recordFirstTime(metric: QuestMetric, receipt: string) {
    load()
    if (!loaded.value) return
    commit(recordEvergreenReceipt(state.value, receipt, [metric], new Date()))
  }

  function claim(questId: string) {
    load()
    const result = claimQuest(rainbowQuestBook, state.value, questId, new Date())
    if (!result.stars) return 0
    commit(recordQuestMetric(result.state, 'quest-claim', 1, new Date()))
    return result.stars
  }

  function tick() {
    now.value = Date.now()
  }

  const resetIn = computed(() => ({
    daily: msUntilQuestReset('daily', new Date(now.value)),
    weekly: msUntilQuestReset('weekly', new Date(now.value)),
  }))

  return {
    load,
    loaded,
    state,
    board,
    daily,
    weekly,
    evergreen,
    readyToClaim,
    badges,
    earnedOn,
    stars,
    toasts,
    dismiss,
    record,
    recordOncePerDay,
    recordFirstTime,
    claim,
    tick,
    resetIn,
  }
}

/** "5h 12m" style countdown for a reset. */
export function formatResetIn(ms: number): string {
  if (!Number.isFinite(ms)) return ''
  const minutes = Math.max(1, Math.round(ms / 60000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const mins = minutes % 60
  if (days) return `${days}d ${hours}h`
  if (hours) return `${hours}h ${mins}m`
  return `${mins}m`
}
