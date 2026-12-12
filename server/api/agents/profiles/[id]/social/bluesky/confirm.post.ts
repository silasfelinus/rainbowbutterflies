import { defineEventHandler, readBody } from 'h3'
import {
  accountResponse,
  callSocialAccounts,
  cleanSocialInput,
  startSocialRoute,
} from '../../../../../../utils/socialAccounts'
import { sanitizeBlueskyConfirmBody } from '../../../../../../../utils/socialAccountsContract'

// Last step of "Connect with Bluesky". Bluesky sends the person back here with
// a one-time code. Kind Robots attaches the account only if the signed-in
// owner of this agent claims it, so a sign-in link someone else started can
// never put your Bluesky account on their agent.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const raw = await readBody<unknown>(event).catch(() => ({}))
  const body = cleanSocialInput(() => sanitizeBlueskyConfirmBody(raw))
  const call = await callSocialAccounts({
    delegationToken,
    profileId,
    path: '/bluesky/oauth-confirm',
    method: 'POST',
    body,
  })
  return call.ok ? accountResponse('bluesky', call.result) : call.response
})
