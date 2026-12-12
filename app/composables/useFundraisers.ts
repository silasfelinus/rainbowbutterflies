type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

/** Who is signed in, shared with the navigation's session state. */
export async function useFundraiserAuth() {
  const { data } = await useFetch<AuthState>('/api/auth/me', {
    key: 'rainbow-auth-me',
    server: true,
    default: (): AuthState => ({ authenticated: false, user: null, expiresAt: null }),
  })
  return data
}

export function fundraiserErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { message?: string }; statusMessage?: string }
    if (candidate.data?.message) return candidate.data.message
    if (candidate.statusMessage) return candidate.statusMessage
  }
  return fallback
}

export function fundraiserErrorField(error: unknown) {
  if (error && typeof error === 'object') {
    const data = (error as { data?: { data?: { field?: unknown } } }).data
    if (typeof data?.data?.field === 'string') return data.data.field
  }
  return null
}

export function loginHref(returnTo: string) {
  return `/login?returnTo=${encodeURIComponent(returnTo)}`
}
