import { createError, defineEventHandler, getHeader, getMethod, getQuery, readBody, setResponseHeaders } from 'h3'
import { issueClubView } from '../../utils/clubView'
import { configuredRainbowSessionSecret, getRainbowSiteOrigin } from '../../utils/authSession'
import { getOptionalRainbowBff } from '../../utils/rainbowBff'
import { kindRobotsAs } from '../../utils/kindRobots'

const closed = () => createError({ statusCode: 404, message: 'That did not open anything.' })
export default defineEventHandler(async event => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  const method = getMethod(event)
  const badge = method === 'GET' && getQuery(event).badge === '1'
  const session = getOptionalRainbowBff(event)
  if (!session) {
    if (badge) return { member: false }
    throw closed()
  }
  let body: Record<string, unknown> | undefined
  if (method === 'POST') {
    if (getHeader(event, 'origin') !== getRainbowSiteOrigin()) throw closed()
    const raw = await readBody<{ name?: unknown; join?: unknown } | null>(event)
    if (!raw || typeof raw !== 'object' || Object.keys(raw).length !== 1) throw closed()
    if (raw.join === true) body = { join: true }
    else if (typeof raw.name === 'string' && raw.name.length <= 100) body = { name: raw.name }
    else throw closed()
  } else if (method !== 'GET') throw closed()
  try {
    const response = await kindRobotsAs<{ success: boolean; data?: { state?: string; clue?: string; title?: string; pitch?: string; member?: boolean } }>({
      path: '/api/v1/mission/rainbow-club',
      token: session.delegationToken, method, body, ...(badge ? { query: { badge: '1' } } : {}),
    })
    const data = response.data
    if (!response.success || !data) throw closed()
    if (badge) return { member: data.member === true }
    if ((data.state === 'joined' || data.state === 'invited') &&
        typeof data.title === 'string' && data.title.length <= 100 &&
        typeof data.pitch === 'string' && data.pitch.length <= 500) {
      const offer = issueClubView(data.state, configuredRainbowSessionSecret())
      return { state: data.state, title: data.title, pitch: data.pitch,
        ...(offer ? { shareUrl: getRainbowSiteOrigin() + '/malaria/club-invitation?offer=' + offer } : {}) }
    }
    if (method === 'GET' && data.state === 'clue' && typeof data.clue === 'string' && data.clue.length <= 300) {
      return { state: 'clue', clue: data.clue }
    }
    throw closed()
  } catch {
    if (badge) return { member: false }
    throw closed()
  }
})