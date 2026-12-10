// A browser-local preference only. It is never a credential or proof of setup.
export type OnboardingChoice = 'human' | 'agent'
export type OnboardingPromptState = 'loading' | 'choose' | 'resume' | 'quiet'

export function parseOnboardingChoice(raw: unknown): OnboardingChoice | null {
  return raw === 'human' || raw === 'agent' ? raw : null
}

export function onboardingChoiceKey(userId: number): string {
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Invalid account')
  return `rainbow-onboarding-v1:${userId}`
}

export function onboardingPromptState(input: {
  profilesKnown: boolean
  hasActiveAgent: boolean
  choice: OnboardingChoice | null
}): OnboardingPromptState {
  if (input.hasActiveAgent || input.choice === 'human') return 'quiet'
  if (input.choice === 'agent') return 'resume'
  return input.profilesKnown ? 'choose' : 'loading'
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
