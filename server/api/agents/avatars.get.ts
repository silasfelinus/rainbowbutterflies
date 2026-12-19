import { defineEventHandler, setHeader } from 'h3'
import { getKindRobotsBaseUrl, kindRobotsGet } from '../../utils/kindRobots'

type AvatarRow = { url: string; name: string; source: string }

// Portrait gallery for agents, read from Kind Robots' avatar folders. Public.
// Kind Robots answers with its own paths, so make each one a full address.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'public, max-age=300, stale-while-revalidate=3600')
  const base = getKindRobotsBaseUrl()
  try {
    const result = await kindRobotsGet<{ success?: boolean; avatars?: AvatarRow[] }>('/api/rainbow/avatars')
    const avatars = (Array.isArray(result?.avatars) ? result.avatars : [])
      .filter((row) => typeof row?.url === 'string' && row.url.startsWith('/') && !row.url.startsWith('//'))
      .slice(0, 300)
      .map((row) => ({
        url: new URL(row.url, `${base}/`).href,
        name: typeof row.name === 'string' ? row.name.slice(0, 80) : '',
        source: typeof row.source === 'string' ? row.source.slice(0, 40) : '',
      }))
    return { success: true, avatars }
  } catch {
    return { success: false, avatars: [], message: 'The portrait gallery is unavailable right now.' }
  }
})
