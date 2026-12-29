import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3'
import { requireRainbowBff } from '../../../utils/rainbowBff'
import { kindRobotsAs } from '../../../utils/kindRobots'
import { kindCharacterCard, type KindCharacterDossier } from '../../../../utils/kindCharacterGallery'

export default defineEventHandler(async (event): Promise<KindCharacterDossier> => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  const session = requireRainbowBff(event)
  const id = getRouterParam(event, 'id') ?? ''
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2_147_483_647) {
    throw createError({ statusCode: 404, message: 'That character was not found.' })
  }
  const { data } = await kindRobotsAs<{ success: boolean; data: KindCharacterDossier }>({
    path: '/api/creative-profiles/catalog/' + id,
    token: session.delegationToken,
  })
  return {
    card: kindCharacterCard(data.card),
    honorific: data.honorific, class: data.class, alignment: data.alignment, gender: data.gender, designer: data.designer,
    presentation: data.presentation, backstory: data.backstory, personality: data.personality, drive: data.drive,
    quirks: data.quirks, voice: data.voice, sampleResponse: data.sampleResponse, achievements: data.achievements,
    stats: data.stats, mind: data.mind,
    crafts: data.crafts.map(({ kind, inspirations, style, statement }) => ({ kind, inspirations, style, statement })),
    needsApproval: data.needsApproval,
  }
})
