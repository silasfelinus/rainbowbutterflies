import { defineEventHandler } from 'h3'
import { callSocialAccounts, startSocialRoute } from '../../../../../utils/socialAccounts'

// Disconnect: Kind Robots deletes the stored bluesky secret for this agent.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const call = await callSocialAccounts({ delegationToken, profileId, path: '/bluesky', method: 'DELETE' })
  return call.ok ? { success: true } : call.response
})
