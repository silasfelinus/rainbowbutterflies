import { defineEventHandler } from 'h3'
import {
  callFundraisers,
  fundraiserIdOf,
  readCleanBody,
  startFundraiserRoute,
} from '../../../utils/fundraisers'
import { cleanReportInput } from '../../../../utils/fundraisersContract'

export default defineEventHandler(async (event) => {
  const { delegationToken } = startFundraiserRoute(event)
  const id = fundraiserIdOf(event)
  const input = await readCleanBody(event, cleanReportInput)
  const result = await callFundraisers<{ message?: unknown }>({
    path: `/${id}/report`,
    method: 'POST',
    token: delegationToken,
    body: input,
  })
  return {
    message:
      typeof result.message === 'string'
        ? result.message.slice(0, 200)
        : 'Thanks for telling us. An administrator will look at it.',
  }
})
