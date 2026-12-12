import { defineEventHandler, readBody } from 'h3'
import {
  callSocialAccounts,
  cleanSocialInput,
  startSocialRoute,
} from '../../../../../../utils/socialAccounts'
import {
  safeBlueskyAuthorizeUrl,
  sanitizeBlueskyConnectBody,
} from '../../../../../../../utils/socialAccountsContract'

// Main path: "Connect with Bluesky". Kind Robots starts the AT Protocol OAuth
// sign-in and returns Bluesky's own approval page. The person signs in there,
// so Rainbow and Kind Robots never see their Bluesky password.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const raw = await readBody<unknown>(event).catch(() => ({}))
  const body = cleanSocialInput(() => sanitizeBlueskyConnectBody(raw))
  const call = await callSocialAccounts({
    delegationToken,
    profileId,
    path: '/bluesky/oauth-start',
    method: 'POST',
    body: { ...body, returnTo: `/agents/social/bluesky?profile=${profileId}` },
  })
  if (!call.ok) return call.response
  const authorizeUrl = safeBlueskyAuthorizeUrl(call.result.authorizeUrl)
  if (!authorizeUrl) {
    return { success: false, code: 'oauth_unavailable', message: 'Bluesky sign-in is not available right now. Use an app password instead.' }
  }
  return { success: true, authorizeUrl }
})
