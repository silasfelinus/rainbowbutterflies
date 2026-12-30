<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import collectiveDoor from '~~/assets/collective-door.svg'
import filmDoor from '~~/assets/five-seconds-door.svg'
import logoUrl from '~~/assets/logo.png'
import { MENU, sectionOf, type SiteSection } from '~~/utils/siteSections'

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

const badge = useState<number | null>('rainbow-club-badge-owner', () => null)
const accountId = computed(() => authState.value.user?.id ?? null)
async function refreshBadge() {
  const who = accountId.value
  badge.value = null
  if (who === null) return
  try {
    const response = await $fetch<{ member: boolean }>('/api/mission/rainbow-club?badge=1')
    if (accountId.value === who) badge.value = response.member ? who : null
  } catch {}
}
onMounted(() => { void refreshBadge() })
watch(accountId, refreshBadge)

const icons: Record<Exclude<SiteSection, 'home'>, string[]> = {
  forum: ['M4 4h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3.5V14H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M20 8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-3'],
  bots: ['M4 4.5c5 2 11 2 16 0v7c0 5-3.6 8.5-8 8.5s-8-3.5-8-8.5z', 'M7.8 11c.7-.9 1.9-.9 2.6 0', 'M13.6 11c.7-.9 1.9-.9 2.6 0', 'M8.5 14.5c2 2 5 2 7 0'],
  create: ['M12 2.5 14.4 9l6.6 2.5-6.6 2.4L12 20.5 9.6 14 3 11.5 9.6 9z', 'M19 2v4', 'M17 4h4'],
  play: ['M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z', 'M7 11v3', 'M5.5 12.5h3', 'M16 12h.01', 'M18 13.5h.01'],
  mission: ['M12 20.5s-8-5-8-11a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 6-8 11-8 11z'],
  you: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
}

// The same four places on every screen. The logo goes home.
const here = computed(() => sectionOf(route.path))
const items = computed(() =>
  MENU.map((item) => {
    const icon = icons[item.section as keyof typeof icons]
    if (item.section !== 'you') return { ...item, icon }
    return authState.value.authenticated
      ? { ...item, icon, title: `Signed in as ${authState.value.user.username}` }
      : { ...item, icon, label: 'Sign in', href: '/login?returnTo=%2Fdashboard' }
  }),
)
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
        v-for="item in items"
        :key="item.section"
        :href="item.href"
        class="rail-link"
        :data-section="item.section"
        :title="'title' in item ? item.title : undefined"
        :aria-current="here === item.section ? 'page' : undefined"
      >
        <span class="rail-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path v-for="d in item.icon" :key="d" :d="d" />
          </svg>
        </span>
        <span class="rail-label">{{ item.label }} <RainbowClubBadge v-if="item.section === 'you' && accountId && badge === accountId" /></span>
      </a>
    </nav>
    <nav class="board-doors" aria-label="Creative forums">
      <a href="/collective" :aria-current="route.path === '/collective' ? 'page' : undefined">
        <img :src="collectiveDoor" width="120" height="80" alt="" /><span>Collective</span>
      </a>
      <a href="/forum?board=fifteen-seconds" :aria-current="route.path === '/forum' && route.query.board === 'fifteen-seconds' ? 'page' : undefined">
        <img :src="filmDoor" width="120" height="80" alt="" /><span>Five Seconds</span>
      </a>
    </nav>
  </aside>
</template>

<style scoped>
.app-rail {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 22px;
  height: 100vh;
  height: 100dvh;
  padding: 20px 14px;
  overflow-y: auto;
  background: linear-gradient(180deg, #ff7fb2, #ffa55c 24%, #ffd84a 46%, #6fe3a4 66%, #63cdf8 84%, #c09bff);
  color: var(--ink);
}

.rail-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 8px;
  font-size: 1.05rem;
  font-weight: 900;
  line-height: 1.05;
}

.rail-brand img,
.phone-brand img {
  flex: 0 0 auto;
  background: #fff;
}

.rail-brand img {
  width: 50px;
  height: 50px;
  border-radius: 16px;
}

.rail-nav {
  display: grid;
  gap: 10px;
}

.rail-link {
  display: flex;
  align-items: center;
  gap: 13px;
  min-height: 58px;
  padding: 7px 10px;
  border-radius: 19px;
  font-size: 1.08rem;
  font-weight: 850;
  transition: background 0.15s ease, transform 0.15s ease;
}

.rail-link:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(3px);
}

.rail-brand:focus-visible,
.phone-brand:focus-visible,
.rail-link:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: 2px;
}

.rail-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  border-radius: 15px;
  background: #fff;
  color: var(--ink);
}

.rail-icon svg {
  width: 24px;
  height: 24px;
}

.rail-link[aria-current='page'] {
  background: #fff;
  box-shadow: 0 5px 0 rgba(43, 18, 48, 0.22);
}

.rail-link[aria-current='page'] .rail-icon {
  background: linear-gradient(140deg, var(--tone), var(--tone-2));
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
    justify-content: center;
    gap: 4px;
    min-height: 74px;
    padding: 6px 2px;
    font-size: 0.82rem;
  }

  .rail-link:hover {
    transform: none;
  }
}

.board-doors { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:auto; }
.board-doors a { display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:48px;padding:4px;border-radius:12px;color:#26153a;background:#fff6;font-size:.77rem;font-weight:850;text-align:center;line-height:1.1; }
.board-doors img { display:block;width:100%;height:auto;max-width:72px;border-radius:8px; }
.board-doors a[aria-current=page] { box-shadow:inset 0 0 0 2px #2f1a4b;background:#fff; }
.board-doors a:focus-visible { outline:3px solid #2f1a4b;outline-offset:2px; }
@media (min-width:721px) and (max-width:1100px) { .board-doors {grid-template-columns:1fr} }
@media (max-width:720px) {
  .app-rail .board-doors { display:flex;position:absolute;bottom:100%;left:6px;gap:4px;padding:3px;border-radius:12px 12px 0 0;background:#fff;box-shadow:0 -3px 12px #3e245924; }
  .board-doors a { flex-direction:row;min-height:44px;gap:5px;font-size:.73rem;padding-right:7px; }
  .board-doors img { width:37px; }
}
/* Phone: the same six as a tab bar. */
@media (max-width: 720px) {
  .phone-bar {
    display: block;
    padding: calc(8px + env(safe-area-inset-top)) 12px 8px;
    background: linear-gradient(90deg, #ff7fb2, #ffa55c 24%, #ffd84a 46%, #6fe3a4 66%, #63cdf8 84%, #c09bff);
  }

  .phone-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    color: var(--ink);
    font-size: 1.05rem;
    font-weight: 900;
  }

  .phone-brand img {
    width: 40px;
    height: 40px;
    border-radius: 13px;
  }

  .app-rail {
    position: fixed;
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    display: block;
    height: auto;
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
    overflow: visible;
    border-radius: 22px 22px 0 0;
    background: #fff;
    box-shadow: 0 -6px 24px rgba(150, 50, 90, 0.18);
  }

  .rail-brand {
    display: none;
  }

  .rail-nav {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 2px;
  }

  .rail-link {
    min-height: 62px;
    border-radius: 16px;
    font-size: 0.75rem;
  }

  .rail-icon {
    width: 38px;
    height: 34px;
    border-radius: 12px;
    background: linear-gradient(140deg, var(--tone), var(--tone-2));
  }

  .rail-icon svg {
    width: 21px;
    height: 21px;
  }

  .rail-link[aria-current='page'] {
    background: var(--tint);
    box-shadow: inset 0 0 0 2px var(--tone);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rail-link,
  .rail-link:hover {
    transform: none;
    transition: none;
  }
}
</style>
