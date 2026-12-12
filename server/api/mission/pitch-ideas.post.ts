import { createError, defineEventHandler, readBody } from 'h3'
import { kindRobotsPost } from '../../utils/kindRobots'
import { pitchIdeaVisitorKey, takePitchIdeaSlot } from '../../utils/pitchIdeaLimit'
import { matchPitchStyle } from '../../utils/secretVibeIndex'
import { rememberFoundSecretVibe } from '../../utils/secretVibeUnlocks'
import { findSecretVibe, secretVibeTile } from '../../data/secretVibes'
import { findMalariaVibe } from '../../../app/data/malariaVibes'
import {
  PITCH_IDEA_SCREEN_MESSAGES,
  screenPitchIdea,
} from '../../../utils/missionPitchIdeaContract'

type UpstreamResponse = {
  success: boolean
  data: { stored: boolean; unlocked: boolean; firstFind: boolean } | null
  message?: string
}

// The pitch idea box. Screens the words, checks them against the public vibes
// and the hidden ones, and hands Kind Robots only the cleaned words and the
// match. Answers are one of: found (a hidden style is now open), exists (a
// public vibe already does this), or thanks (saved for a human to read).
// "thanks" never says whether anything hidden exists.
export default defineEventHandler(async (event) => {
  if (!takePitchIdeaSlot(pitchIdeaVisitorKey(event))) {
    throw createError({
      statusCode: 429,
      message: 'That is a lot of great ideas. Give it a minute and try again.',
    })
  }

  const body = await readBody<{ text?: unknown } | null>(event)
  const screen = screenPitchIdea(body?.text)
  if (!screen.ok) {
    throw createError({ statusCode: 400, message: PITCH_IDEA_SCREEN_MESSAGES[screen.reason] })
  }

  const match = screen.flagged ? null : matchPitchStyle(screen.text)
  const vaultKey = String(useRuntimeConfig().rainbowVaultKey || process.env.RAINBOW_VAULT_KEY || '')

  let upstream: UpstreamResponse
  try {
    upstream = await kindRobotsPost<UpstreamResponse>(
      '/api/v1/mission/pitch-ideas',
      {
        text: screen.text,
        matchedKind: match?.kind ?? 'none',
        matchedSlug: match?.slug ?? null,
      },
      vaultKey ? { 'x-rainbow-vault-key': vaultKey } : {},
    )
  } catch {
    throw createError({
      statusCode: 503,
      message: 'The idea box is closed for a moment. Please try again soon.',
    })
  }
  if (!upstream?.success || !upstream.data) {
    throw createError({
      statusCode: 503,
      message: 'The idea box is closed for a moment. Please try again soon.',
    })
  }

  if (match?.kind === 'secret' && upstream.data.unlocked) {
    const spec = findSecretVibe(match.slug)
    if (spec) {
      const today = new Date().toISOString().slice(0, 10)
      rememberFoundSecretVibe(spec.slug, today)
      return {
        success: true,
        data: { result: 'found' as const, firstFind: upstream.data.firstFind, tile: secretVibeTile(spec, today) },
      }
    }
  }

  if (match?.kind === 'public') {
    const vibe = findMalariaVibe(match.slug)
    if (vibe) {
      return {
        success: true,
        data: { result: 'exists' as const, slug: vibe.slug, name: vibe.name, emoji: vibe.emoji },
      }
    }
  }

  return { success: true, data: { result: 'thanks' as const } }
})
