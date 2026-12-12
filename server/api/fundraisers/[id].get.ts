import { createError, defineEventHandler, setHeader } from 'h3'
import { callFundraisers, fundraiserIdOf, optionalToken } from '../../utils/fundraisers'
import { toFundraiserView } from '../../../utils/fundraisersContract'

// One fundraiser. Signed-in posters also see their own while it waits for review.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const id = fundraiserIdOf(event)
  let result: { fundraiser?: unknown }
  try {
    result = await callFundraisers<{ fundraiser?: unknown }>({
      path: `/${id}`,
      token: optionalToken(event),
    })
  } catch {
    throw createError({ statusCode: 404, message: 'That fundraiser is not here.' })
  }
  const fundraiser = toFundraiserView(result.fundraiser)
  if (!fundraiser) throw createError({ statusCode: 404, message: 'That fundraiser is not here.' })
  return { fundraiser }
})
