import type { H3Event } from 'h3'
import { getRequestIP } from 'h3'

// Per-visitor flood guard for the idea box, kept in memory only. There is no
// daily cap: a visitor can keep guessing and unlocking all day. This only
// slows someone pasting ideas faster than a person types. Kind Robots sees
// every suggestion as coming from this server, so this is where one visitor
// is told to slow down. Nothing here is stored or forwarded.
const MINUTE_MS = 60_000
const PER_MINUTE = 6
const MAX_TRACKED = 5_000

type Window = { minuteStart: number; minute: number }
const windows = new Map<string, Window>()

export function pitchIdeaVisitorKey(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: true }) || 'unknown'
}

export function takePitchIdeaSlot(key: string, now = Date.now()): boolean {
  let window = windows.get(key)
  if (!window) {
    if (windows.size >= MAX_TRACKED) {
      for (const [oldKey, old] of windows) {
        if (now - old.minuteStart >= MINUTE_MS) windows.delete(oldKey)
      }
      if (windows.size >= MAX_TRACKED) windows.delete(windows.keys().next().value!)
    }
    window = { minuteStart: now, minute: 0 }
    windows.set(key, window)
  }
  if (now - window.minuteStart >= MINUTE_MS) {
    window.minuteStart = now
    window.minute = 0
  }
  if (window.minute >= PER_MINUTE) return false
  window.minute++
  return true
}
