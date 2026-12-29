import { defineEventHandler, getQuery, setResponseHeaders } from 'h3'
import { requireRainbowBff } from '../../utils/rainbowBff'
import { kindRobotsAs } from '../../utils/kindRobots'
import { safeKindCharacterImagePath, type KindCharacterPage } from '../../../utils/kindCharacterGallery'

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
    items: result.data.items.map((card) => ({
      id: card.id, name: card.name, species: card.species, role: card.role, title: card.title, bio: card.bio,
      icon: card.icon, imagePath: safeKindCharacterImagePath(card), hasOwnedPortrait: card.hasOwnedPortrait === true,
      isPublic: card.isPublic, isMature: card.isMature, botId: card.botId,
    })),
    nextCursor: result.data.nextCursor,
  }
})
