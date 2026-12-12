import { defineEventHandler, setResponseStatus } from 'h3'
import { callFundraisers, readCleanBody, startFundraiserRoute } from '../../utils/fundraisers'
import { cleanFundraiserInput, toFundraiserView } from '../../../utils/fundraisersContract'

export default defineEventHandler(async (event) => {
  const { delegationToken } = startFundraiserRoute(event)
  const input = await readCleanBody(event, cleanFundraiserInput)
  const result = await callFundraisers<{ fundraiser?: unknown; message?: unknown }>({
    path: '',
    method: 'POST',
    token: delegationToken,
    body: { ...input, confirmed: true },
  })
  setResponseStatus(event, 201)
  return { fundraiser: toFundraiserView(result.fundraiser) }
})
