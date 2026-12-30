import { defineEventHandler, setResponseHeaders } from 'h3'
import { malariaVibes } from '../../../app/data/malariaVibes'
import { MALARIA_STAGES, malariaProgressComplete, malariaUnlockedStage } from '../../../utils/malariaProgressRules'
import { secretVibes } from '../../data/secretVibes'
import { loadMalariaProgress } from '../../utils/malariaProgress'
import { listFoundSecretVibes } from '../../utils/secretVibeUnlocks'

const labels = new Map([...malariaVibes, ...secretVibes].map(vibe => [vibe.slug, { name: vibe.name, emoji: vibe.emoji }]))

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  const [{ visited, signedIn }, earned] = await Promise.all([
    loadMalariaProgress(event),
    listFoundSecretVibes().catch(() => []),
  ])
  const seen = new Set(visited)
  const legacy = new Set(earned.map(row => row.slug))
  const unlocked = malariaUnlockedStage(visited)
  return {
    signedIn,
    completed: malariaProgressComplete(visited),
    stages: MALARIA_STAGES.map((group, index) => ({
      unlocked: index <= unlocked,
      pitches: group.map(slug => ({
        slug, ...labels.get(slug), visited: seen.has(slug), accessible: index <= unlocked || legacy.has(slug),
      })),
    })),
  }
})