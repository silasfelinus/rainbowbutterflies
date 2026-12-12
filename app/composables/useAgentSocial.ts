import { computed, ref } from 'vue'
import {
  NO_CAPABILITIES,
  emptySocialAccount,
  type SocialAccountView,
  type SocialCapabilities,
  type SocialPlatform,
} from '~~/utils/socialAccountsContract'

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

export type SocialAgentProfile = {
  id: number
  name: string
  description: string | null
  avatarImage: string | null
  isActive: boolean
}

export function socialErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { message?: string }; message?: string }
    if (candidate.data?.message) return candidate.data.message
  }
  return fallback
}

/**
 * Shared state for the social setup pages: who is signed in, which agent is
 * selected (?profile=), and what Kind Robots says about its connections.
 * Never holds a password or key after a request finishes.
 */
export async function useAgentSocial() {
  const route = useRoute()
  const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
    key: 'rainbow-auth-me',
    server: true,
    default: (): AuthState => ({ authenticated: false, user: null, expiresAt: null }),
  })

  const requested = Number(typeof route.query.profile === 'string' ? route.query.profile : NaN)
  const profiles = ref<SocialAgentProfile[]>([])
  const selectedId = ref<number | null>(Number.isSafeInteger(requested) && requested > 0 ? requested : null)
  const capabilities = ref<SocialCapabilities>({ ...NO_CAPABILITIES })
  const accounts = ref<Record<SocialPlatform, SocialAccountView>>({
    bluesky: emptySocialAccount('bluesky'),
    moltbook: emptySocialAccount('moltbook'),
  })
  const storageMessage = ref('')
  const loading = ref(false)
  const loaded = ref(false)
  const errorMessage = ref('')

  const signedIn = computed(() => authState.value.authenticated)
  const activeProfiles = computed(() => profiles.value.filter((profile) => profile.isActive))
  const selectedProfile = computed(() => activeProfiles.value.find((profile) => profile.id === selectedId.value) ?? null)

  async function loadAccounts() {
    if (!selectedProfile.value) return
    const result = await $fetch<{
      success: boolean
      capabilities?: SocialCapabilities
      accounts?: SocialAccountView[]
      message?: string
    }>(`/api/agents/profiles/${selectedProfile.value.id}/social`)
    capabilities.value = result.capabilities ?? { ...NO_CAPABILITIES }
    storageMessage.value = result.capabilities?.storageReady ? '' : result.message ?? ''
    for (const account of result.accounts ?? []) {
      if (account.platform === 'bluesky' || account.platform === 'moltbook') accounts.value[account.platform] = account
    }
  }

  async function load() {
    if (!signedIn.value || loading.value) return
    loading.value = true
    errorMessage.value = ''
    try {
      const result = await $fetch<{ success: boolean; profiles?: SocialAgentProfile[] }>('/api/agents/profiles')
      profiles.value = result.profiles ?? []
      if (!activeProfiles.value.some((profile) => profile.id === selectedId.value)) {
        selectedId.value = activeProfiles.value[0]?.id ?? null
      }
      await loadAccounts()
      loaded.value = true
    } catch (error) {
      errorMessage.value = socialErrorMessage(error, 'Could not load your agents.')
    } finally {
      loading.value = false
    }
  }

  async function selectProfile(id: number) {
    selectedId.value = id
    accounts.value = { bluesky: emptySocialAccount('bluesky'), moltbook: emptySocialAccount('moltbook') }
    await navigateTo({ query: { ...route.query, profile: String(id) } }, { replace: true })
    try {
      await loadAccounts()
    } catch (error) {
      errorMessage.value = socialErrorMessage(error, 'Could not load social accounts.')
    }
  }

  return {
    authState,
    signedIn,
    profiles,
    activeProfiles,
    selectedId,
    selectedProfile,
    capabilities,
    accounts,
    storageMessage,
    loading,
    loaded,
    errorMessage,
    load,
    loadAccounts,
    selectProfile,
  }
}
