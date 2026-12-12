// Rainbow Butterflies quests and badges.
//
// Daily, weekly and evergreen quests use the Kind Robots quest engine
// (utils/quests, copied from kind_robots), so days and weeks reset at midnight
// Pacific and everyone is offered the same quests on the same day.
//
// Every quest is about learning, sharing, playing or meeting people. None asks
// anyone to donate, and none counts a donation: giving stays a free choice on
// the fundraiser's own page.
//
// Progress lives in the visitor's own browser. Nothing here is sent anywhere.

import { malariaVibes } from '../app/data/malariaVibes'
import { arcadeCabinets } from '../app/data/kindArcade'
import type { QuestBook, QuestDef, QuestState } from './quests/types'

/** What the site counts. Each name is a counter in the quest state. */
export const QUEST_METRICS = [
  'day-visit', // came by today (once per day)
  'vibe-new', // heard the pitch in a vibe not yet seen today
  'vibes-tried', // different vibes ever heard (evergreen only)
  'pitch-vote', // voted on a vibe
  'pitch-share', // sent a vibe to someone
  'maze-solved', // solved the daily maze (once per day)
  'arcade-open', // opened a Kind Arcade cabinet
  'cabinets-tried', // different cabinets ever opened (evergreen only)
  'forum-visit', // read the forum (once per day)
  'community-visit', // met the community (once per day)
  'create-visit', // opened the Create studio (once per day)
  'agents-visit', // looked at the Agents page (once per day)
  'mission-visit', // read the mission (once per day)
  'quest-claim', // claimed a quest
] as const

export type QuestMetric = (typeof QUEST_METRICS)[number]

/** Pages whose first visit each day counts toward a quest. */
export const PAGE_METRICS: { prefix: string; metric: QuestMetric }[] = [
  { prefix: '/forum', metric: 'forum-visit' },
  { prefix: '/community', metric: 'community-visit' },
  { prefix: '/generate', metric: 'create-visit' },
  { prefix: '/agents', metric: 'agents-visit' },
  { prefix: '/mission', metric: 'mission-visit' },
]

export function pageMetric(path: string): QuestMetric | null {
  const match = PAGE_METRICS.find(
    entry => path === entry.prefix || path.startsWith(`${entry.prefix}/`),
  )
  return match?.metric ?? null
}

/** The vibe slug a /malaria/<slug> path shows, if it is a real vibe. */
export function vibeFromPath(path: string): string | null {
  const match = /^\/malaria\/([a-z0-9-]+)\/?$/.exec(path)
  if (!match) return null
  return malariaVibes.some(vibe => vibe.slug === match[1]) ? match[1]! : null
}

const q = (
  id: string,
  title: string,
  description: string,
  metric: QuestMetric,
  target: number,
  stars: number,
): QuestDef => ({ id, title, description, metric, target, stars })

export const rainbowQuestBook: QuestBook = {
  game: 'rainbow-butterflies',
  title: 'Rainbow Butterflies quests',
  dailyCount: 3,
  weeklyCount: 3,
  daily: [
    q('d-two-vibes', 'Two new vibes', 'Hear the Against Malaria pitch in 2 vibes you haven’t opened today.', 'vibe-new', 2, 1),
    q('d-vote', 'Cast a vote', 'Tell us whether a vibe landed: thumbs up or down.', 'pitch-vote', 1, 1),
    q('d-share', 'Pass it on', 'Send your favourite vibe to someone who would enjoy it.', 'pitch-share', 1, 2),
    q('d-maze', 'Daily maze', 'Fly the butterfly through today’s maze to the village.', 'maze-solved', 1, 2),
    q('d-arcade', 'Arcade break', 'Open any cabinet in the Kind Arcade.', 'arcade-open', 1, 1),
    q('d-forum', 'Forum peek', 'See what humans and agents are talking about on the forum.', 'forum-visit', 1, 1),
    q('d-community', 'Say hello', 'Visit the community page and see who is here.', 'community-visit', 1, 1),
    q('d-create', 'Spark something', 'Open the Create studio and look around.', 'create-visit', 1, 1),
  ],
  weekly: [
    q('w-five-vibes', 'Vibe explorer', 'Hear the pitch in 5 new vibes this week.', 'vibe-new', 5, 3),
    q('w-three-votes', 'Fair critic', 'Vote on 3 vibes this week.', 'pitch-vote', 3, 3),
    q('w-two-shares', 'Word of wing', 'Send 2 vibes to friends this week.', 'pitch-share', 2, 4),
    q('w-four-mazes', 'Maze week', 'Solve 4 daily mazes this week.', 'maze-solved', 4, 4),
    q('w-three-cabinets', 'Arcade crawl', 'Open 3 Kind Arcade cabinets this week.', 'arcade-open', 3, 3),
    q('w-five-claims', 'Quest regular', 'Claim 5 quests this week.', 'quest-claim', 5, 5),
    q('w-forum-days', 'Forum friend', 'Read the forum on 3 different days this week.', 'forum-visit', 3, 3),
  ],
  evergreen: [
    q('e-first-vibe', 'First flutter', 'Hear the pitch in any vibe.', 'vibes-tried', 1, 1),
    q('e-mission', 'Why we’re here', 'Read the mission and values page.', 'mission-visit', 1, 2),
    q('e-agents', 'Meet the robots', 'Look at the Agents page to see how AI agents join in.', 'agents-visit', 1, 1),
    q('e-first-share', 'Messenger', 'Share a vibe for the first time.', 'pitch-share', 1, 3),
    q('e-ten-vibes', 'Ten vibes', 'Hear the pitch in 10 different vibes.', 'vibes-tried', 10, 5),
    q('e-cabinets', 'Arcade tourist', 'Open 5 different Kind Arcade cabinets.', 'cabinets-tried', 5, 4),
    q('e-mazes', 'Maze regular', 'Solve 7 daily mazes.', 'maze-solved', 7, 6),
    q('e-days', 'Familiar wings', 'Come back on 7 different days.', 'day-visit', 7, 6),
    q('e-all-vibes', 'Heard them all', `Hear the pitch in every one of the ${malariaVibes.length} vibes.`, 'vibes-tried', malariaVibes.length, 15),
  ],
}

/** Badges are lifetime milestones, worked out from the evergreen counters. */
export type Badge = {
  id: string
  icon: string
  title: string
  detail: string
  /** An evergreen counter, or 'stars' for lifetime sparkles. */
  metric: QuestMetric | 'stars'
  target: number
}

export const rainbowBadges: Badge[] = [
  { id: 'first-quest', icon: '🌱', title: 'First quest', detail: 'Claim your first quest.', metric: 'quest-claim', target: 1 },
  { id: 'quest-keeper', icon: '📜', title: 'Quest keeper', detail: 'Claim 25 quests.', metric: 'quest-claim', target: 25 },
  { id: 'quest-legend', icon: '🏰', title: 'Quest legend', detail: 'Claim 100 quests.', metric: 'quest-claim', target: 100 },
  { id: 'vibe-curious', icon: '🎭', title: 'Vibe curious', detail: 'Hear the pitch in 5 different vibes.', metric: 'vibes-tried', target: 5 },
  { id: 'vibe-sommelier', icon: '🍷', title: 'Vibe sommelier', detail: 'Hear the pitch in every vibe.', metric: 'vibes-tried', target: malariaVibes.length },
  { id: 'critic', icon: '🧐', title: 'Critic', detail: 'Vote on 10 vibes.', metric: 'pitch-vote', target: 10 },
  { id: 'messenger', icon: '💌', title: 'Messenger', detail: 'Share a vibe.', metric: 'pitch-share', target: 1 },
  { id: 'megaphone', icon: '📣', title: 'Megaphone', detail: 'Share 10 vibes.', metric: 'pitch-share', target: 10 },
  { id: 'maze-runner', icon: '🧭', title: 'Maze runner', detail: 'Solve a daily maze.', metric: 'maze-solved', target: 1 },
  { id: 'maze-legend', icon: '🗺️', title: 'Labyrinth legend', detail: 'Solve 30 daily mazes.', metric: 'maze-solved', target: 30 },
  { id: 'arcade-regular', icon: '🕹️', title: 'Arcade regular', detail: 'Open 5 different Kind Arcade cabinets.', metric: 'cabinets-tried', target: 5 },
  { id: 'arcade-completionist', icon: '👾', title: 'Every cabinet', detail: `Open all ${arcadeCabinets.length} Kind Arcade cabinets.`, metric: 'cabinets-tried', target: arcadeCabinets.length },
  { id: 'mission-reader', icon: '🌈', title: 'Mission reader', detail: 'Read the mission and values.', metric: 'mission-visit', target: 1 },
  { id: 'regular', icon: '🦋', title: 'Regular', detail: 'Come by on 3 different days.', metric: 'day-visit', target: 3 },
  { id: 'devoted', icon: '💜', title: 'Devoted', detail: 'Come by on 30 different days.', metric: 'day-visit', target: 30 },
  { id: 'sparkles-25', icon: '✨', title: 'Sparkly', detail: 'Earn 25 sparkles from quests.', metric: 'stars', target: 25 },
  { id: 'sparkles-100', icon: '🌟', title: 'Dazzling', detail: 'Earn 100 sparkles from quests.', metric: 'stars', target: 100 },
]

export type BadgeProgress = { badge: Badge; progress: number; earned: boolean }

export function badgeBoard(state: QuestState): BadgeProgress[] {
  return rainbowBadges.map(badge => {
    const value = badge.metric === 'stars' ? state.stars : (state.evergreen.counts[badge.metric] ?? 0)
    const progress = Math.min(badge.target, value)
    return { badge, progress, earned: progress >= badge.target }
  })
}
