import type { H3Event } from 'h3'
import { getRequestIP } from 'h3'

// Per-visitor limit for the idea box, kept in memory only. Kind Robots sees
// every suggestion as coming from this server, so this is where one visitor
// is told to slow down. Nothing here is stored or forwarded.
const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * 60_000
const PER_MINUTE = 6
const PER_DAY = 40
const MAX_TRACKED = 5_000

type Window = { minuteStart: number; minute: number; dayStart: number; day: number }
const windows = new Map<string, Window>()

export function pitchIdeaVisitorKey(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: true }) || 'unknown'
}

export function takePitchIdeaSlot(key: string, now = Date.now()): boolean {
  let window = windows.get(key)
  if (!window) {
    if (windows.size >= MAX_TRACKED) {
      for (const [oldKey, old] of windows) {
        if (now - old.dayStart >= DAY_MS) windows.delete(oldKey)
      }
      if (windows.size >= MAX_TRACKED) windows.delete(windows.keys().next().value!)
    }
    window = { minuteStart: now, minute: 0, dayStart: now, day: 0 }
    windows.set(key, window)
  }
  if (now - window.minuteStart >= MINUTE_MS) {
    window.minuteStart = now
    window.minute = 0
  }
  if (now - window.dayStart >= DAY_MS) {
    window.dayStart = now
    window.day = 0
  }
  if (window.minute >= PER_MINUTE || window.day >= PER_DAY) return false
  window.minute++
  window.day++
  return true
}
