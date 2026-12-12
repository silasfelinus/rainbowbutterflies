import { defineEventHandler } from 'h3'
import { callFundraisers, fundraiserIdOf, startFundraiserRoute } from '../../../utils/fundraisers'
import { toFundraiserView } from '../../../../utils/fundraisersContract'

export default defineEventHandler(async (event) => {
  const { delegationToken } = startFundraiserRoute(event)
  const id = fundraiserIdOf(event)
  const result = await callFundraisers<{ fundraiser?: unknown }>({
    path: `/${id}/withdraw`,
    method: 'POST',
    token: delegationToken,
  })
  return { fundraiser: toFundraiserView(result.fundraiser) }
})
