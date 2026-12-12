import { defineEventHandler, readBody } from 'h3'
import {
  accountResponse,
  callSocialAccounts,
  cleanSocialInput,
  startSocialRoute,
} from '../../../../../utils/socialAccounts'
import { sanitizeBlueskyAppPasswordBody } from '../../../../../../utils/socialAccountsContract'

// Backup path: the person pastes a Bluesky app password. Kind Robots checks it
// with Bluesky, encrypts it, and stores it. It is never returned or logged.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const raw = await readBody<unknown>(event)
  const body = cleanSocialInput(() => sanitizeBlueskyAppPasswordBody(raw))
  const call = await callSocialAccounts({
    delegationToken,
    profileId,
    path: '/bluesky/app-password',
    method: 'POST',
    body,
  })
  return call.ok ? accountResponse('bluesky', call.result) : call.response
})
