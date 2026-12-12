// Small web games for Rainbow, picked from the Kind Robots game pitches in
// Conductor (pitches/daily/2026-10-01 to 2026-10-12). The picks are daily,
// shareable and need no AI or server to play, which suits a mission site that
// people visit for a minute and pass along. See docs/PLAY.md for the reasons.

export type PlayGame = {
  slug: string
  title: string
  emoji: string
  blurb: string
  /** Conductor pitch the game comes from. */
  pitch: string
  from: string
  to: string
  href?: string
}

/** Built and playable on Rainbow. */
export const dailyGames: PlayGame[] = [
  {
    slug: 'daily-maze',
    title: 'Daily Maze',
    emoji: '🧭',
    blurb: 'One maze a day, the same for everyone. Fly the bed net to the village.',
    pitch: 'pitches/daily/2026-10-03 Kind Daily Maze',
    from: '#3ddc97',
    to: '#7ee8c2',
    href: '/play/daily-maze',
  },
]

/** Picked for Rainbow, not built yet, best fit first. */
export const plannedGames: PlayGame[] = [
  { slug: 'daily-riddle', title: 'Daily Riddle.', emoji: '🧩', blurb: 'One riddle a day with three hints and a picture that reveals as you guess.', pitch: 'pitches/daily Kind Daily Riddle (approved)', from: '#ff9f43', to: '#ffd23f' },
  { slug: 'sticker-stamp', title: 'Kindness Passport.', emoji: '🛂', blurb: 'Do one small kind thing a day and collect a stamp for it.', pitch: 'pitches/daily/2026-10-07 Kind Sticker Stamp Quest', from: '#ff6b8b', to: '#ffb36b' },
  { slug: 'species-quiz', title: 'Which butterfly are you?', emoji: '🦋', blurb: 'Twelve questions sort you into one of 16 butterflies, each with a share card.', pitch: 'pitches/daily Robot Species Sorting Quiz (approved)', from: '#8f6bff', to: '#3fb6ff' },
  { slug: 'trivia-trail', title: 'Malaria Trivia Trail.', emoji: '🗺️', blurb: 'Answer questions about nets, mosquitoes and kindness to move along a map.', pitch: 'pitches/daily Kind Trivia Trail (approved)', from: '#3fb6ff', to: '#3ddc97' },
  { slug: 'memory-match', title: 'Net Match.', emoji: '🃏', blurb: 'Flip cards to pair nets with the villages that need them.', pitch: 'pitches/daily Robot Memory Match', from: '#e86bff', to: '#ff8fd8' },
  { slug: 'lantern-letters', title: 'Sky Lantern Letters.', emoji: '🏮', blurb: 'Build a kind note from a bank of rhymes and send it up as a lantern to share.', pitch: 'pitches/daily Robot Sky Lantern Letters', from: '#ffb36b', to: '#e86bff' },
]
