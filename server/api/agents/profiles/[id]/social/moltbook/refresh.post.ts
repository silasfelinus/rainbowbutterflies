import { defineEventHandler } from 'h3'
import {
  accountResponse,
  callSocialAccounts,
  startSocialRoute,
} from '../../../../../../utils/socialAccounts'

// Ask Kind Robots to check with Moltbook whether the person finished claiming.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const call = await callSocialAccounts({
    delegationToken,
    profileId,
    path: '/moltbook/refresh',
    method: 'POST',
    body: {},
  })
  return call.ok ? accountResponse('moltbook', call.result) : call.response
})
