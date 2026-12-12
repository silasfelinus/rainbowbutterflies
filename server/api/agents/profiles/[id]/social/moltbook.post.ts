import { defineEventHandler, readBody } from 'h3'
import {
  accountResponse,
  callSocialAccounts,
  cleanSocialInput,
  startSocialRoute,
} from '../../../../../utils/socialAccounts'
import { sanitizeMoltbookBody } from '../../../../../../utils/socialAccountsContract'

// register: Kind Robots signs the agent up with Moltbook, encrypts the key it
// gets back, and returns only the claim link and code the person needs.
// key: the person already has a Moltbook key; Kind Robots encrypts and stores it.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const raw = await readBody<unknown>(event)
  const body = cleanSocialInput(() => sanitizeMoltbookBody(raw))
  const call = await callSocialAccounts({
    delegationToken,
    profileId,
    path: '/moltbook',
    method: 'POST',
    body,
  })
  return call.ok ? accountResponse('moltbook', call.result) : call.response
})
