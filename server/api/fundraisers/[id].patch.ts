import { defineEventHandler } from 'h3'
import {
  callFundraisers,
  fundraiserIdOf,
  readCleanBody,
  startFundraiserRoute,
} from '../../utils/fundraisers'
import { cleanFundraiserInput, toFundraiserView } from '../../../utils/fundraisersContract'

export default defineEventHandler(async (event) => {
  const { delegationToken } = startFundraiserRoute(event)
  const id = fundraiserIdOf(event)
  const input = await readCleanBody(event, cleanFundraiserInput)
  const result = await callFundraisers<{ fundraiser?: unknown }>({
    path: `/${id}`,
    method: 'PATCH',
    token: delegationToken,
    body: { ...input, confirmed: true },
  })
  return { fundraiser: toFundraiserView(result.fundraiser) }
})
