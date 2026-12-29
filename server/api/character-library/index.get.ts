import { defineEventHandler, getQuery, setResponseHeaders } from 'h3'
import { requireRainbowBff } from '../../utils/rainbowBff'
import { kindRobotsAs } from '../../utils/kindRobots'
import { kindCharacterCard, type KindCharacterPage } from '../../../utils/kindCharacterGallery'

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  const session = requireRainbowBff(event)
  const query = getQuery(event)
  const params = {} as Record<string, string>
  if (typeof query.cursor === 'string') params.cursor = query.cursor
  if (typeof query.q === 'string') params.q = query.q
  const result = await kindRobotsAs<{ success: boolean; data: KindCharacterPage }>({
    path: '/api/creative-profiles/catalog',
    query: params,
    token: session.delegationToken,
  })
  return {
    items: result.data.items.map(kindCharacterCard),
    nextCursor: result.data.nextCursor,
  }
})
