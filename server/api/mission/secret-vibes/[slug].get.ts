import { createError, defineEventHandler, getQuery, getRouterParam, setResponseHeaders } from 'h3'
import { secretVibeFromClue } from '../../../utils/secretVibeClues'
import { listFoundSecretVibes } from '../../../utils/secretVibeUnlocks'
import { findSecretVibe, secretVibePage } from '../../../data/secretVibes'
import { normalizePitchSlug } from '../../../../utils/missionPitchIdeaContract'

// One found hidden style, ready to render. A style that is not built, or not
// found yet, gets the same 404 as a vibe that does not exist at all.
export default defineEventHandler(async (event) => {
  const slug = normalizePitchSlug(getRouterParam(event, 'slug'))
  const spec = slug ? findSecretVibe(slug) : null
  const notFound = () =>
    createError({ statusCode: 404, message: 'That vibe is not on the menu (yet).' })
  if (!spec) throw notFound()

  const clue = getQuery(event).clue
  if (clue !== undefined) {
    const found = secretVibeFromClue(spec.slug, clue)
    if (!found) throw notFound()
    setResponseHeaders(event, {
      'Cache-Control': 'public, max-age=60',
      'X-Robots-Tag': 'noindex',
    })
    return { success: true, data: { ...secretVibePage(found, ''), fromClue: true } }
  }

  let rows
  try {
    rows = await listFoundSecretVibes()
  } catch {
    throw createError({ statusCode: 503, message: 'That vibe is taking a nap. Try again soon.' })
  }
  const row = rows.find((item) => item.slug === spec.slug)
  if (!row) throw notFound()

  event.node.res.setHeader('Cache-Control', 'public, max-age=60')
  return { success: true, data: secretVibePage(spec, row.unlockedOn) }
})
