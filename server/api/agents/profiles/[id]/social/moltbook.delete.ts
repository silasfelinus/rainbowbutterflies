import { defineEventHandler } from 'h3'
import { callSocialAccounts, startSocialRoute } from '../../../../../utils/socialAccounts'

// Disconnect: Kind Robots deletes the stored moltbook secret for this agent.
export default defineEventHandler(async (event) => {
  const { delegationToken, profileId } = startSocialRoute(event)
  const call = await callSocialAccounts({ delegationToken, profileId, path: '/moltbook', method: 'DELETE' })
  return call.ok ? { success: true } : call.response
})
