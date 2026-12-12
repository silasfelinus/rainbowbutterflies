import { defineEventHandler } from 'h3'
import { kindRobotsGet } from '../../utils/kindRobots'
import type { MissionPitchTally } from '../../../utils/missionMetricsContract'

type PitchTallyResponse = {
  success: boolean
  data: {
    pitches: MissionPitchTally[]
    totals: { up: number; down: number; shares: number }
  } | null
  message?: string
  statusCode?: number
}

export default defineEventHandler(async (event) => {
  try {
    const response = await kindRobotsGet<PitchTallyResponse>(
      '/api/v1/mission/pitches',
    )
    if (!response?.success || !response.data) throw new Error('no tally')

    event.node.res.setHeader('Cache-Control', 'public, max-age=30')
    return {
      success: true,
      data: {
        pitches: response.data.pitches,
        totals: response.data.totals,
      },
      statusCode: 200,
    }
  } catch {
    // The pitch pages still work without counts, for example before Kind
    // Robots ships the tally endpoint.
    event.node.res.statusCode = 503
    return {
      success: false,
      data: null,
      message: 'Pitch counts are not available right now.',
      statusCode: 503,
    }
  }
})
