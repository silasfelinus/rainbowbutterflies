import { defineEventHandler } from 'h3'
import {
  accountsResponse,
  callSocialAccounts,
  notReadyAccountsResponse,
  startSocialRoute,
} from '../../../../../utils/socialAccounts'

export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const call = await callSocialAccounts({ delegationToken, profileId })
  return call.ok ? accountsResponse(call.result) : notReadyAccountsResponse()
})
