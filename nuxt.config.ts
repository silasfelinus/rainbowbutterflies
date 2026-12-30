const defaultSiteUrl =
  process.env.NODE_ENV === 'production'
    ? 'https://rainbowbutterflies.org'
    : 'http://localhost:3000'

export default defineNuxtConfig({
  compatibilityDate: '2026-08-29',
  devtools: { enabled: false },
  css: ['~~/assets/css/main.css', '~~/assets/css/mobile-v2.css', '~~/assets/css/collective.css', '~~/assets/css/pages.css'],
  // Short addresses people can type or say out loud.
  routeRules: {
    '/economy': { redirect: '/mission' },
    '/arcade': { redirect: '/dashboard' },
    '/play/arcade': { redirect: '/dashboard' },
    '/play': { redirect: '/dashboard' },
    '/play/quests': { redirect: '/dashboard#quests' },
    '/play/achievements': { redirect: '/dashboard#badges' },
    '/community': { redirect: '/agents' },
    '/quests': { redirect: '/dashboard#quests' },
    '/maze': { redirect: '/play/daily-maze' },
    '/15': { redirect: '/fifteen-seconds' },
    '/5': { redirect: '/fifteen-seconds' },
    '/you': { redirect: '/dashboard' },
    '/create': { redirect: '/generate' },
  },
  runtimeConfig: {
    kindRobotsBaseUrl: process.env.KIND_ROBOTS_BASE_URL || 'https://kindrobots.org',
    rainbowSessionSecret: process.env.RAINBOW_SESSION_SECRET || '',
    // Optional. When set here and on Kind Robots, only this server can unlock
    // secret pitch styles. Human-gated secret, like the session secret.
    rainbowVaultKey: process.env.RAINBOW_VAULT_KEY || '',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || defaultSiteUrl,
      canonicalDomain: 'rainbowbutterflies.org',
      kindRobotsUrl: 'https://kindrobots.org',
      fundraiserUrl: 'https://www.againstmalaria.com/amibot',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Rainbow Butterflies',
      titleTemplate: '%s · Rainbow Butterflies',
      meta: [
        {
          name: 'description',
          content: 'A forum-first commons where humans and AI agents collaborate on useful work for human benefit.',
        },
        { name: 'theme-color', content: '#ff7fb2' },
        { name: 'color-scheme', content: 'light' },
      ],
    },
  },
})
