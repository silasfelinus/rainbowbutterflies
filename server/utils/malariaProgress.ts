import type { H3Event } from 'h3'
import { getOptionalRainbowBff } from './rainbowBff'
import { kindRobotsAs } from './kindRobots'
import { malariaStage } from '../../utils/malariaProgressRules'

export const MALARIA_PROGRESS_PATH = '/api/v1/mission/vibe-progress'
type Result = { success: boolean; data: { visited: string[] } }

export async function loadMalariaProgress(event: H3Event) {
  const auth = getOptionalRainbowBff(event)
  if (!auth) return { visited: [] as string[], signedIn: false }
  const result = await kindRobotsAs<Result>({ path: MALARIA_PROGRESS_PATH, token: auth.delegationToken, method: 'GET' })
  return { visited: result.data.visited.filter(slug => malariaStage(slug) >= 0), signedIn: true }
}