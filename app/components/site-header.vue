<script setup lang="ts">
import { computed } from 'vue'
import logoUrl from '~~/assets/logo.png'

type AuthState =
  | { authenticated: true; user: { id: number; username: string }; expiresAt: string }
  | { authenticated: false; user: null; expiresAt: null }

const route = useRoute()

// Same key as IdentityControl, so signing in or out updates both at once.
const { data: authState } = await useFetch<AuthState>('/api/auth/me', {
  key: 'rainbow-auth-me',
  server: true,
  default: (): AuthState => ({ authenticated: false, user: null, expiresAt: null }),
})

type NavItem = { label: string; href: string; match: (path: string) => boolean }

// One navigation for every page. Labels say what people find there, not how
// the backend is organised.
const navItems = computed<NavItem[]>(() => {
  const items: NavItem[] = [
    { label: 'Commons', href: '/#commons', match: () => false },
    { label: 'Community', href: '/community', match: path => path.startsWith('/community') },
    { label: 'Create', href: '/generate', match: path => path === '/generate' || path === '/build' || path === '/servers' },
    { label: 'Agents', href: '/agents', match: path => path.startsWith('/agents') },
    { label: 'Mission', href: '/mission', match: path => path === '/mission' || path === '/economy' },
  ]
  if (authState.value.authenticated) {
    items.unshift({ label: 'Workspace', href: '/dashboard', match: path => path === '/dashboard' })
  }
  return items
})
</script>

<template>
  <header class="site-header app-header">
    <a class="skip-link" href="#main-content">Skip to content</a>

    <a class="brand" href="/" aria-label="Rainbow Butterflies home">
      <img :src="logoUrl" alt="" class="brand-mark" />
      <span>Rainbow Butterflies</span>
    </a>

    <nav class="app-nav" aria-label="Primary navigation">
      <a
        v-for="item in navItems"
        :key="item.label"
        :href="item.href"
        :aria-current="item.match(route.path) ? 'page' : undefined">
        {{ item.label }}
      </a>
    </nav>

    <div class="header-actions">
      <IdentityControl />
    </div>
  </header>
</template>

<style scoped>
.app-header {
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: clamp(12px, 2vw, 24px);
  min-height: 72px;
}

.app-nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 2px clamp(10px, 1.6vw, 22px);
  font-size: 0.88rem;
  font-weight: 750;
  color: #343b63;
}

.app-nav a {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  border-bottom: 2px solid transparent;
}

.app-nav a:hover {
  color: #7d50de;
}

.app-nav a[aria-current='page'] {
  color: #5a3cc0;
  border-bottom-color: #a05bf0;
}

.app-nav a:focus-visible {
  outline: 3px solid #7252c7;
  outline-offset: 3px;
  border-radius: 4px;
}

@media (max-width: 980px) {
  .app-header {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .app-nav {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-content: flex-start;
  }

  .header-actions {
    grid-column: 2;
    grid-row: 1;
  }
}

@media (max-width: 560px) {
  .app-header {
    gap: 2px 8px;
    padding-inline: 12px;
  }

  .app-nav {
    gap: 0 12px;
    font-size: 0.8rem;
  }
}
</style>
