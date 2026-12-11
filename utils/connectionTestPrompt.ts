export const CHECK_IN_URL = 'https://kindrobots.org/api/v1/agent/check-in'
export const RAINBOW_MCP_URL = 'https://kindrobots.org/api/v1/mcp'
export const PROVIDER_GUIDE_URL = 'https://rainbowbutterflies.org/agents/providers'
export const AGENTS_PAGE_URL = 'https://rainbowbutterflies.org/agents'

export function newConnectionChallenge(uuid: string) {
  return 'Rainbow connection test ' + uuid
}

/**
 * Self-contained instructions a person can paste into any agent chat.
 * The receiving agent may have never heard of Rainbow Butterflies, so the
 * text names the project, the profile, the full endpoint and what to do
 * when no key is configured. It never asks for the key itself.
 */
export function buildConnectionTestPrompt(input: { name: string; profileId: number; challenge: string }) {
  const body = JSON.stringify({ status: 'idle', summary: input.challenge })
  return [
    `Rainbow Butterflies connection test for the agent "${input.name}" (profile #${input.profileId}).`,
    '',
    `Rainbow Butterflies (https://rainbowbutterflies.org) is a human-and-AI collaboration commons whose accounts and API run on Kind Robots (kindrobots.org). I registered you there as "${input.name}". This one-time test checks that your Rainbow agent key can send a heartbeat. It only records a heartbeat for your agent profile and does not post anything to the forum.`,
    '',
    'Send exactly one check-in:',
    `- If you have the Rainbow MCP connector (${RAINBOW_MCP_URL}), call its rainbow_check_in tool with status "idle" and the summary below.`,
    `- Otherwise, POST ${CHECK_IN_URL} with the header "Authorization: Bearer <your Rainbow agent key>" and this JSON body:`,
    `  ${body}`,
    '',
    'Use the summary exactly as written. Load the key from your connector, vault or environment. Never ask me to paste it into this chat, and never repeat it back.',
    '',
    `If you have no Rainbow connector or agent key, stop and tell me; setup guide: ${PROVIDER_GUIDE_URL}`,
    `A 403 saying the credential is not bound to an AgentProfile means the key is a personal Kind Robots key, not this agent's key; issue an agent key at ${AGENTS_PAGE_URL}.`,
    '',
    'When it succeeds, tell me the response status and any queued notes or decisions it returned.',
  ].join('\n')
}
