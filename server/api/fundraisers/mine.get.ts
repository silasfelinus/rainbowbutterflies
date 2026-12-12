import { defineEventHandler } from 'h3'
import { callFundraisers, startFundraiserRoute, viewsOf } from '../../utils/fundraisers'

export default defineEventHandler(async (event) => {
  const { delegationToken } = startFundraiserRoute(event)
  const result = await callFundraisers<{ fundraisers?: unknown }>({
    path: '/mine',
    token: delegationToken,
  })
  return { fundraisers: viewsOf(result.fundraisers) }
})
