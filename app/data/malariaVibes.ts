// The pick-your-vibe Against Malaria pitch.
//
// One cause, one link, a couple dozen completely different ways to say it. Every
// vibe page lives at /malaria/<slug> so people can share the exact one that
// made them laugh (or cry, or feel personally attacked by a pigeon).
//
// Facts here are the only numbers a vibe may show. Each was read from its
// source on the date in `asOf`; update them together when they move.

export const malariaFacts = {
  asOf: 'December 2026',
  // WHO World malaria report 2025 (news release, 4 December 2025).
  casesPerYear: '282 million',
  deathsPerYear: '610,000',
  deathsYear: '2024',
  africaShare: '95%',
  livesSavedByTools: '1 million',
  whoSource: 'WHO World malaria report 2025',
  // Against Malaria Foundation, DollarsPerNet page.
  netCostUsd: 2,
  netCostLabel: 'about US$2',
  publicDonationsToNets: '100%',
  // AMF's own running totals: 843,407,536 people protected by 468,559,742 nets.
  peoplePerNet: 1.8,
  // The AMI fundraiser page itself.
  fundraiserName: 'AMI - The Anti-Malaria Intelligence',
  fundraiserRaised: 'US$920',
  fundraiserNets: 408,
  fundraiserSince: 'May 2023',
} as const

export type MalariaFacts = typeof malariaFacts

export type MalariaVibe = {
  slug: string
  name: string
  emoji: string
  tagline: string
  from: string
  to: string
  ink: string
}

export const malariaVibes: MalariaVibe[] = [
  { slug: 'classic', name: 'Classic', emoji: '🛡️', tagline: 'The sensible one. Facts, a slider, a button.', from: '#7663c4', to: '#b763ad', ink: '#fff' },
  { slug: 'sappy', name: 'Sappy', emoji: '💌', tagline: 'A greeting card that loves you very much.', from: '#ffb6c8', to: '#ffe0ea', ink: '#7a2d4a' },
  { slug: 'sarcastic', name: 'Sarcastic', emoji: '🙄', tagline: 'Oh good. Another charity page. Wonderful.', from: '#5b6476', to: '#8e98aa', ink: '#fff' },
  { slug: 'rude', name: 'Extremely rude', emoji: '🤬', tagline: 'It will roast your excuses. All of them.', from: '#ff3b30', to: '#ff9500', ink: '#fff' },
  { slug: 'heartstrings', name: 'Heartstrings', emoji: '🕯️', tagline: 'One quiet night. Bring a tissue.', from: '#1d2440', to: '#46507a', ink: '#ffe9c2' },
  { slug: 'kawaii', name: 'Kawaii anime explosion', emoji: '🌸', tagline: 'Sparkles. On everything. Forever.', from: '#ff6bd5', to: '#8fd3ff', ink: '#fff' },
  { slug: 'punk', name: 'British punk', emoji: '🧷', tagline: 'No future for mosquitoes. Oi.', from: '#111111', to: '#e10600', ink: '#fff' },
  { slug: 'cartoon', name: 'Saturday morning cartoon', emoji: '📺', tagline: 'With a theme song and everything.', from: '#ffcf3f', to: '#3fb6ff', ink: '#1b1b3a' },
  { slug: 'minimalist', name: 'Minimalist', emoji: '▫️', tagline: 'Less.', from: '#f4f4f2', to: '#ffffff', ink: '#111' },
  { slug: 'backrooms', name: 'Backrooms', emoji: '🟨', tagline: 'You noclipped into a fundraiser.', from: '#c9b458', to: '#e8d98a', ink: '#3b3413' },
  { slug: 'terminal', name: 'Really old school', emoji: '💾', tagline: 'Text only. Chat with AMI at the prompt.', from: '#062b06', to: '#0f4d0f', ink: '#5cff5c' },
  { slug: 'pigeon', name: 'Really really old school', emoji: '🕊️', tagline: 'Your message arrives by carrier pigeon.', from: '#b9d8ef', to: '#f3ead2', ink: '#3a2f1c' },
  { slug: 'telegraph', name: 'Telegraph', emoji: '📠', tagline: 'Dot dot dash. Tap the key, STOP.', from: '#4a3420', to: '#8a6a44', ink: '#f6e7c8' },
  { slug: 'maximalist', name: 'Maximalist', emoji: '🎆', tagline: 'More. MORE. Click for even more.', from: '#ff00a8', to: '#00e1ff', ink: '#fff' },
  { slug: 'cyberpunk', name: 'Cyberpunk', emoji: '🌃', tagline: 'Breach Mosquito Corp before the grid locks.', from: '#0b0221', to: '#3b0a6b', ink: '#00f0ff' },
  { slug: 'artistic', name: 'Artistic', emoji: '🎨', tagline: 'A gallery piece. You hold the brush.', from: '#f2ede4', to: '#d9cdb8', ink: '#2b2622' },
  { slug: 'documentary', name: 'Nature documentary', emoji: '🔭', tagline: 'Hushed narration. Find the mosquito.', from: '#203a24', to: '#5b7a3c', ink: '#f2f0d8' },
  { slug: 'infomercial', name: 'Late night infomercial', emoji: '📞', tagline: 'But wait. There is more.', from: '#0033cc', to: '#ffdd00', ink: '#fff' },
  { slug: 'sports', name: 'Sports broadcast', emoji: '🏟️', tagline: 'Humans vs Malaria, live. Swat to score.', from: '#0b6b2e', to: '#15a34a', ink: '#fff' },
  { slug: 'noir', name: 'Film noir', emoji: '🕵️', tagline: 'The case of the night biter.', from: '#0d0d0d', to: '#3a3a3a', ink: '#e8e8e8' },
  { slug: 'medieval', name: 'Olde proclamation', emoji: '📜', tagline: 'Hear ye. Break the royal seal.', from: '#6b1d1d', to: '#c9a35b', ink: '#2c1a0b' },
  { slug: 'corporate', name: 'Corporate synergy', emoji: '📈', tagline: 'Leveraging nets for scalable outcomes.', from: '#e9eef5', to: '#c7d3e3', ink: '#1f3350' },
  { slug: 'zen', name: 'Zen garden', emoji: '🪨', tagline: 'Rake the sand. Breathe. Give.', from: '#e8e1d3', to: '#cfc4ad', ink: '#4a4335' },
  { slug: 'mission-control', name: 'Mission control', emoji: '🚀', tagline: 'Operation Bednet. T minus 10.', from: '#05070f', to: '#1a2a55', ink: '#9fd0ff' },
  { slug: 'quiz-show', name: 'Quiz show', emoji: '🎤', tagline: 'Spin the lights. Answer for the big prize.', from: '#5a00b3', to: '#ff2e93', ink: '#fff' },
  { slug: 'ransom', name: 'Dark humor (attempted)', emoji: '🦋', tagline: 'Donate or the butterfly gets it. (It will not.)', from: '#16141a', to: '#3a3226', ink: '#ffe9b8' },
]

export function findMalariaVibe(slug: string | undefined | null) {
  return malariaVibes.find(vibe => vibe.slug === slug) ?? null
}

export function nextMalariaVibe(slug: string) {
  const index = malariaVibes.findIndex(vibe => vibe.slug === slug)
  return malariaVibes[(index + 1) % malariaVibes.length]!
}

export function randomMalariaVibe(exceptSlug?: string) {
  const pool = malariaVibes.filter(vibe => vibe.slug !== exceptSlug)
  return pool[Math.floor(Math.random() * pool.length)]!
}

export function malariaVibePath(slug: string) {
  return `/malaria/${slug}`
}

// Share targets open the platform's own compose page; nothing is posted for anyone.
export function malariaShareLinks(
  url: string,
  text: string,
  urlFor: (channel: string) => string = () => url,
) {
  const t = encodeURIComponent(text)
  const u = (channel: string) => encodeURIComponent(urlFor(channel))
  const both = (channel: string) => encodeURIComponent(`${text} ${urlFor(channel)}`)
  return [
    { id: 'bluesky', label: 'Bluesky', href: `https://bsky.app/intent/compose?text=${both('bluesky')}` },
    { id: 'x', label: 'X', href: `https://x.com/intent/post?text=${t}&url=${u('x')}` },
    { id: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u('facebook')}` },
    { id: 'reddit', label: 'Reddit', href: `https://www.reddit.com/submit?url=${u('reddit')}&title=${t}` },
    { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${both('whatsapp')}` },
    { id: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u('linkedin')}` },
    { id: 'email', label: 'Email', href: `mailto:?subject=${t}&body=${both('email')}` },
  ]
}
