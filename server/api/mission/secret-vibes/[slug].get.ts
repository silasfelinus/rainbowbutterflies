import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3'
import { listFoundSecretVibes } from '../../../utils/secretVibeUnlocks'
import { findSecretVibe, secretVibePage } from '../../../data/secretVibes'
import { normalizePitchSlug } from '../../../../utils/missionPitchIdeaContract'
import { malariaStage } from '../../../../utils/malariaProgressRules'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  const slug = normalizePitchSlug(getRouterParam(event, 'slug'))
  const spec = slug ? findSecretVibe(slug) : null
  const missing = () => createError({ statusCode: 404, message: 'That vibe is not on the menu (yet).' })
  if (!spec) throw missing()

  // A direct ordinary URL opens just this pitch. The gallery still filters its
  // stages by real account visits; a GET never records progress or a discovery.
  if (malariaStage(spec.slug) > 0) return { success: true, data: secretVibePage(spec, '') }

  // Preserve older earned access only for discovered pitches outside the roster.
  const earned = (await listFoundSecretVibes().catch(() => [])).find(row => row.slug === spec.slug)
  if (earned) return { success: true, data: secretVibePage(spec, earned.unlockedOn) }
  throw missing()
})
