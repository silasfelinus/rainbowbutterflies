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

// Where an item shows. Phones get a five-tab bar, tablets a slim rail with
// small labels, desktops a full sidebar with the account card at the bottom.
type Reach = 'all' | 'wide' | 'compact'
type NavItem = {
  label: string
  href: string
  icon: keyof typeof icons
  color: string
  reach: Reach
  match: (path: string) => boolean
}

const icons = {
  home: ['M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  forum: [
    'M4 4h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3.5V14H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M20 8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-3',
  ],
  collective: [
    'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
    'M3 16l5-5 4 4 3-3 6 6',
    'M15.5 8.5h.01',
  ],
  community: [
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M2 21v-1a6 6 0 0 1 12 0v1',
    'M16 3.2a4 4 0 0 1 0 7.6',
    'M22 21v-1a6 6 0 0 0-4-5.6',
  ],
  create: ['M12 2.5 14.4 9l6.6 2.5-6.6 2.4L12 20.5 9.6 14 3 11.5 9.6 9z', 'M19 2v4', 'M17 4h4'],
  agents: [
    'M12 2v3',
    'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
    'M9 12.5h.01',
    'M15 12.5h.01',
    'M9 16.5h6',
  ],
  play: [
    'M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z',
    'M7 11v3',
    'M5.5 12.5h3',
    'M16 12h.01',
    'M18 13.5h.01',
  ],
  films: ['M4 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M17 10l5-3v10l-5-3z'],
  mission: ['M12 20.5s-8-5-8-11a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 6-8 11-8 11z'],
  workspace: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M3 14h7v7H3z', 'M14 14h7v7h-7z'],
  you: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
}

const accountPaths = ['/settings', '/notifications', '/login', '/messages', '/my-page']

const navItems = computed<NavItem[]>(() => {
  const signedIn = authState.value.authenticated
  const items: NavItem[] = [
    { label: 'Home', href: '/', icon: 'home', color: '#ff6b8b', reach: 'all', match: p => p === '/' },
    { label: 'Forum', href: '/forum', icon: 'forum', color: '#ff9f43', reach: 'all', match: p => p.startsWith('/forum') },
    { label: 'Collective', href: '/collective', icon: 'collective', color: '#e86bff', reach: 'wide', match: p => ['/collective', '/private', '/bots'].some(path => p.startsWith(path)) },
    { label: 'Community', href: '/community', icon: 'community', color: '#ffd23f', reach: 'wide', match: p => p.startsWith('/community') },
    { label: 'Create', href: '/generate', icon: 'create', color: '#3ddc97', reach: 'all', match: p => p === '/generate' || p === '/build' || p === '/servers' },
    { label: 'Agents', href: '/agents', icon: 'agents', color: '#3fb6ff', reach: 'all', match: p => p.startsWith('/agents') },
    { label: 'Play', href: '/play', icon: 'play', color: '#3ddc97', reach: 'wide', match: p => p.startsWith('/play') },
    { label: '15 Seconds', href: '/fifteen-seconds', icon: 'films', color: '#ff8a5c', reach: 'wide', match: p => p.startsWith('/fifteen-seconds') },
    { label: 'Mission', href: '/mission', icon: 'mission', color: '#b98bff', reach: 'wide', match: p => p === '/mission' || p === '/economy' || p.startsWith('/malaria') || p.startsWith('/fundraisers') },
  ]
  if (signedIn) {
    items.splice(1, 0, { label: 'Workspace', href: '/dashboard', icon: 'workspace', color: '#e86bff', reach: 'wide', match: p => p === '/dashboard' })
  }
  items.push({
    label: 'You',
    href: signedIn ? '/settings' : '/login?returnTo=%2Fsettings',
    icon: 'you',
    color: '#ff6bd5',
    reach: 'compact',
    match: p => accountPaths.some(path => p.startsWith(path)),
  })
  return items
})
</script>

<template>
  <a class="skip-link" href="#main-content">Skip to content</a>

  <header class="phone-bar">
    <a class="phone-brand" href="/" aria-label="Rainbow Butterflies home">
      <img :src="logoUrl" alt="" />
      <span>Rainbow Butterflies</span>
    </a>
  </header>

  <aside class="app-rail">
    <a class="rail-brand" href="/" aria-label="Rainbow Butterflies home">
      <img :src="logoUrl" alt="" />
      <span>Rainbow<br />Butterflies</span>
    </a>

    <nav class="rail-nav" aria-label="Primary navigation">
      <a
        v-for="item in navItems"
        :key="item.label"
        :href="item.href"
        class="rail-link"
        :class="`reach-${item.reach}`"
        :style="{ '--tone': item.color }"
        :aria-current="item.match(route.path) ? 'page' : undefined"
      >
        <span class="rail-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path v-for="d in icons[item.icon]" :key="d" :d="d" />
          </svg>
        </span>
        <span class="rail-label">{{ item.label }}</span>
      </a>
    </nav>

    <div class="rail-identity">
      <IdentityControl />
    </div>
  </aside>
</template>

<style scoped>
.app-rail {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 18px;
  height: 100vh;
  height: 100dvh;
  padding: 20px 14px;
  overflow-y: auto;
  background:
    radial-gradient(circle at 0% 0%, rgba(255, 107, 139, 0.35), transparent 14rem),
    radial-gradient(circle at 100% 100%, rgba(63, 182, 255, 0.3), transparent 16rem),
    linear-gradient(180deg, #2a1d6b, #1b1448);
  color: #fff;
}

.rail-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 8px;
  font-size: 1.02rem;
  font-weight: 900;
  line-height: 1.05;
}

.rail-brand img {
  width: 46px;
  height: 46px;
  flex: 0 0 auto;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
}

.rail-nav {
  display: grid;
  gap: 6px;
}

.rail-link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 6px 10px;
  border-radius: 16px;
  color: rgba(255, 255, 255, 0.86);
  font-size: 1rem;
  font-weight: 800;
  transition: background 0.15s ease, transform 0.15s ease;
}

.rail-link:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(2px);
}

.rail-link:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 2px;
}

.rail-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  border-radius: 13px;
  background: var(--tone);
  color: #1b1448;
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.22);
}

.rail-icon svg {
  width: 22px;
  height: 22px;
}

.rail-link[aria-current='page'] {
  background: #fff;
  color: #1b1448;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
}

.reach-compact {
  display: none;
}

.rail-identity {
  margin-top: auto;
  padding: 10px;
  border-radius: 18px;
  background: #fff;
  color: #2b2160;
}

.phone-bar {
  display: none;
}

/* Tablet: a slim rail with the label under each icon, like an app. */
@media (max-width: 1100px) {
  .app-rail {
    align-items: center;
    padding: 14px 8px;
  }

  .rail-brand span {
    display: none;
  }

  .rail-brand {
    padding: 0;
  }

  .rail-nav {
    width: 100%;
  }

  .rail-link {
    flex-direction: column;
    gap: 4px;
    min-height: 66px;
    padding: 6px 2px;
    font-size: 0.7rem;
    text-align: center;
  }

  .rail-link:hover {
    transform: none;
  }

  .reach-compact {
    display: flex;
  }

  .rail-identity {
    display: none;
  }
}

/* Phone: a slim brand bar on top and a five-tab bar at the bottom. */
@media (max-width: 720px) {
  .phone-bar {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    height: 54px;
    padding: 0 14px;
    background: linear-gradient(90deg, #2a1d6b, #3a2590);
    color: #fff;
  }

  .phone-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    font-weight: 900;
  }

  .phone-brand img {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    background: #fff;
  }

  .app-rail {
    position: fixed;
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    height: auto;
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
    overflow: visible;
    border-radius: 22px 22px 0 0;
    box-shadow: 0 -10px 30px rgba(27, 20, 72, 0.25);
  }

  .rail-brand {
    display: none;
  }

  .rail-nav {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 2px;
  }

  .reach-wide {
    display: none;
  }

  .rail-link {
    min-height: 60px;
    border-radius: 14px;
    font-size: 0.68rem;
  }

  .rail-icon {
    width: 34px;
    height: 34px;
    border-radius: 11px;
  }

  .rail-icon svg {
    width: 19px;
    height: 19px;
  }
}
</style>
