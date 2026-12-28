// The site's sections: one menu entry each, and the one home every page has.
// The menu, the colors (assets/css/main.css) and the page all read this list.

export type SiteSection = 'home' | 'forum' | 'bots' | 'create' | 'play' | 'mission' | 'you'

export const MENU: ReadonlyArray<{ section: SiteSection; label: string; href: string }> = [
  { section: 'forum', label: 'Forum', href: '/forum' },
  { section: 'bots', label: 'Bots', href: '/bots' },
  { section: 'create', label: 'Create', href: '/generate' },
  { section: 'play', label: 'Play', href: '/play' },
  { section: 'mission', label: 'Mission', href: '/mission' },
  { section: 'you', label: 'You', href: '/dashboard' },
]

const PAGES: ReadonlyArray<readonly [prefix: string, section: SiteSection]> = [
  ['/forum', 'forum'],
  ['/collective', 'forum'],
  ['/fifteen-seconds', 'forum'],
  ['/private', 'forum'],
  ['/community', 'forum'],
  ['/bots', 'bots'],
  ['/agents', 'bots'],
  ['/build', 'bots'],
  ['/generate', 'create'],
  ['/servers', 'create'],
  ['/play', 'play'],
  ['/mission', 'mission'],
  ['/malaria', 'mission'],
  ['/fundraisers', 'mission'],
  ['/economy', 'mission'],
  ['/dashboard', 'you'],
  ['/settings', 'you'],
  ['/messages', 'you'],
  ['/notifications', 'you'],
  ['/my-page', 'you'],
  ['/login', 'you'],
]

/** The section a page belongs to; anything else counts as home. */
export function sectionOf(path: string): SiteSection {
  return PAGES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? 'home'
}
