import { defineEventHandler, getQuery, setHeader } from 'h3'
import { FUNDRAISERS_NOT_READY, callFundraisers, viewsOf } from '../../utils/fundraisers'
import { FUNDRAISER_CAUSES } from '../../../utils/fundraisersContract'

// Public list of approved community fundraisers. If Kind Robots is
// unreachable or not updated yet, the page shows a friendly empty state.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const cause = FUNDRAISER_CAUSES.find((entry) => entry.key === getQuery(event).cause)?.key
  try {
    const result = await callFundraisers<{ fundraisers?: unknown }>({
      path: cause ? `?cause=${cause}` : '',
    })
    return { available: true, fundraisers: viewsOf(result.fundraisers) }
  } catch {
    return { available: false, fundraisers: [], message: FUNDRAISERS_NOT_READY }
  }
})
