import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3'
import { listFoundSecretVibes } from '../../../utils/secretVibeUnlocks'
import { findSecretVibe, secretVibePage } from '../../../data/secretVibes'
import { normalizePitchSlug } from '../../../../utils/missionPitchIdeaContract'
import { malariaStage, malariaUnlockedStage } from '../../../../utils/malariaProgressRules'
import { loadMalariaProgress } from '../../../utils/malariaProgress'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  const slug = normalizePitchSlug(getRouterParam(event, 'slug'))
  const spec = slug ? findSecretVibe(slug) : null
  if (!spec) throw createError({ statusCode: 404, message: 'That vibe is not on the menu (yet).' })
  const earned = (await listFoundSecretVibes().catch(() => [])).find(row => row.slug === spec.slug)
  if (earned) return { success: true, data: secretVibePage(spec, earned.unlockedOn) }
  const { signedIn, visited } = await loadMalariaProgress(event)
  const stage = malariaStage(spec.slug)
  if (!signedIn || stage < 1 || stage > malariaUnlockedStage(visited)) {
    throw createError({ statusCode: 403, message: 'Visit the previous stages to open this pitch.' })
  }
  return { success: true, data: secretVibePage(spec, '') }
})
