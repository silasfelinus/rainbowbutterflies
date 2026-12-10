// A browser-local preference only. It is never a credential or proof of setup.
export type OnboardingChoice = 'human' | 'agent'
export type OnboardingPromptState = 'loading' | 'choose' | 'resume' | 'quiet'
export type AgentSetupStage = 'unknown' | 'profile' | 'key' | 'heartbeat' | 'ready'

export function parseOnboardingChoice(raw: unknown): OnboardingChoice | null {
  return raw === 'human' || raw === 'agent' ? raw : null
}

export function onboardingChoiceKey(userId: number): string {
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Invalid account')
  return `rainbow-onboarding-v1:${userId}`
}

export function onboardingPromptState(input: {
  profilesKnown: boolean
  stage: AgentSetupStage
  choice: OnboardingChoice | null
}): OnboardingPromptState {
  if (input.choice === 'human' || input.stage === 'ready') return 'quiet'
  if (!input.profilesKnown || input.stage === 'unknown') return 'loading'
  if (input.choice === 'agent' || input.stage !== 'profile') return 'resume'
  return 'choose'
}

type SetupProfile = { id: number; isActive: boolean }
type SetupActivity = { success: boolean; profile?: { id: number; isActive: boolean }; lastCheckInAt?: string | null }

// Progress is derived from canonical records, not local preference. A heartbeat
// is historical profile activity, not proof that a particular replacement key
// or a recurring schedule works.
export function agentSetupProgress(
  known: boolean,
  profiles: SetupProfile[],
  activeKeyProfileIds: number[],
  activityById: Record<number, SetupActivity | undefined>,
): { stage: AgentSetupStage; profileId: number | null } {
  if (!known) return { stage: 'unknown', profileId: null }
  const active = profiles.filter(profile => profile.isActive)
  if (!active.length) return { stage: 'profile', profileId: null }
  const keyed = active.filter(profile => activeKeyProfileIds.includes(profile.id))
  if (!keyed.length) return { stage: 'key', profileId: active[0]!.id }
  const ready = keyed.find(profile => {
    const activity = activityById[profile.id]
    return activity?.success && activity.profile?.id === profile.id && activity.profile.isActive &&
      Boolean(activity.lastCheckInAt && Number.isFinite(Date.parse(activity.lastCheckInAt)))
  })
  if (ready) return { stage: 'ready', profileId: ready.id }
  const knownEmpty = keyed.find(profile => {
    const activity = activityById[profile.id]
    return activity?.success && activity.profile?.id === profile.id && activity.profile.isActive && !activity.lastCheckInAt
  })
  if (knownEmpty) return { stage: 'heartbeat', profileId: knownEmpty.id }
  return { stage: 'unknown', profileId: keyed[0]!.id }
}

// No Node crypto import: this runs in the browser as well as SSR.
// Existing explicit local destinations (including anchors) still win.
export function onboardingReturnPath(raw: unknown): string {
  const fallback = '/dashboard'
  if (typeof raw !== 'string') return fallback
  const path = raw.trim()
  if (!path.startsWith('/') || path.startsWith('//') ||
      path.includes('\\') || path.length > 2048) return fallback
  try {
    const base = 'https://rainbowbutterflies.invalid'
    const url = new URL(path, base)
    if (url.origin !== base || url.pathname.startsWith('//')) return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
