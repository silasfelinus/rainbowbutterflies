// The Kind Arcade lives on Kind Robots. Rainbow keeps its own doorway to it.
//
// Slugs and paths match kind_robots utils/arcade/games.ts (HALL_GAMES). Each
// cabinet opens at /play/arcade?game=<slug>; a linked game opens at its own
// page. Blurbs here are short rewrites for small screens.

export type ArcadeCabinet = {
  slug: string
  title: string
  emoji: string
  blurb: string
  /** Kind Robots path when the game has its own page instead of a cabinet. */
  path?: string
  /** Pinned at the top because it is about mosquitoes, nets or butterflies. */
  mission?: boolean
  from: string
  to: string
}

export const arcadeCabinets: ArcadeCabinet[] = [
  { slug: 'kind-pinball', title: 'Kind Pinball', emoji: '🎯', blurb: 'AMI Village Rescue: a 3D table where your shots fly bed nets to villages.', mission: true, from: '#ff6b8b', to: '#ffb36b' },
  { slug: 'butterfly-blaster', title: 'Butterfly Blaster', emoji: '🦋', blurb: 'Break up mosquito swarms before they reach the village.', mission: true, from: '#8f6bff', to: '#3fb6ff' },
  { slug: 'butterfly-joust', title: 'Butterfly Joust', emoji: '🏇', blurb: 'Ride a rainbow butterfly and bonk grumpy moth riders from above.', mission: true, from: '#ff6bd5', to: '#8f6bff' },
  { slug: 'superkate-spectrum', title: 'Superkate’s Spectrum', emoji: '🌈', blurb: 'A rainbow-haired stylist pops colour bubbles to save a grey city.', mission: true, from: '#ff9f43', to: '#ff6bd5' },
  { slug: 'rain-catcher', title: 'Rain Catcher', emoji: '🌧️', blurb: 'Grow gardens with rain while catching hail, dust devils and comets.', from: '#3fb6ff', to: '#3ddc97' },
  { slug: 'lantern-swarm', title: 'Lantern Swarm', emoji: '🏮', blurb: 'Fly the Long Night Festival and bring the dawn home.', from: '#ffb36b', to: '#e86bff' },
  { slug: 'battery-maze', title: 'Battery Maze', emoji: '🔋', blurb: 'Steer a cat-eared robot through a glitchy power grid.', from: '#ffd23f', to: '#3ddc97' },
  { slug: 'rescue-rally', title: 'Rescue Rally', emoji: '🤖', blurb: 'Reboot glitched helper bots into friends with a kindness beam.', from: '#3fb6ff', to: '#8f6bff' },
  { slug: 'sink-suds', title: 'Sink Suds', emoji: '🫧', blurb: 'One brave soap bubble washes the whole robot house.', from: '#7fd3ff', to: '#c3a4ff' },
  { slug: 'pipe-pals', title: 'Pipe Pals', emoji: '🪠', blurb: 'Flip grumpy critters crawling out of the plumbing.', from: '#3ddc97', to: '#3fb6ff' },
  { slug: 'gloom-invaders', title: 'Gloom Invaders', emoji: '☁️', blurb: 'Cheer up gloomy clouds and grow a garden through four seasons.', from: '#8f6bff', to: '#7fd3ff' },
  { slug: 'hedgehog-crossing', title: 'Hedgehog Crossing', emoji: '🦔', blurb: 'Lead a hedgehog family safely across six regions.', from: '#ff9f43', to: '#3ddc97' },
  { slug: 'ribbon-riders', title: 'Ribbon Riders', emoji: '🎀', blurb: 'Race the Lantern Festival Circuit and wrap your rivals in ribbon.', from: '#ff6b8b', to: '#ffd23f' },
  { slug: 'burrow-buddy', title: 'Burrow Buddy', emoji: '🥕', blurb: 'Restore seasonal gardens and rescue creatures underground.', from: '#ffb36b', to: '#c96d14' },
  { slug: 'repair-rampage', title: 'Repair Rampage', emoji: '🔧', blurb: 'Rebuild storm-damaged towns and rescue kittens.', from: '#ff9f43', to: '#ff6b8b' },
  { slug: 'kindness-gauntlet', title: 'Kindness Gauntlet', emoji: '🗝️', blurb: 'Help a forgetful old mainframe remember in the Deep Archive.', from: '#4b2aa8', to: '#3fb6ff' },
  { slug: 'prize-show-panic', title: 'Prize Show Panic', emoji: '📺', blurb: 'A robot game show broadcast as a season of studio rooms.', from: '#ffd23f', to: '#ff6bd5' },
  { slug: 'zuzu-ghost-trail', title: 'Zuzu: Ghost Trail', emoji: '🐨', blurb: 'A koala ronin walks a haunted weird-west trail.', from: '#46507a', to: '#8f6bff' },
  { slug: 'station-sweep', title: 'Station Sweep', emoji: '🛰️', blurb: 'Sweep space stations, rescue crew and fill the Terrarium.', from: '#1d2440', to: '#3fb6ff' },
  { slug: 'brick-bloom', title: 'Brick Bloom', emoji: '🌷', blurb: 'Restore glasshouses by planting blooms with a pollen ball.', from: '#3ddc97', to: '#ff6bd5' },
  { slug: 'seed-lander', title: 'Seed Lander', emoji: '🌰', blurb: 'Land seed pods softly on wilted sky islands.', from: '#7ee8c2', to: '#3fb6ff' },
  { slug: 'pixel-hop', title: 'Pixel Hop', emoji: '🔷', blurb: 'Hop a pyramid of tiles and repaint every top.', from: '#3fb6ff', to: '#ffd23f' },
  { slug: 'glitch-garden', title: 'Glitch Garden', emoji: '🍄', blurb: 'Fix a glitch-worm winding through a mushroom garden.', from: '#3ddc97', to: '#8f6bff' },
  { slug: 'quilt-quest', title: 'Quilt Quest', emoji: '🧵', blurb: 'A needle-bot stitches colourful patches across a quilt.', from: '#ff6bd5', to: '#ffd23f' },
  { slug: 'cocoa-counter', title: 'Cocoa Counter', emoji: '☕', blurb: 'Serve cozy drinks to regulars across six cafes.', from: '#c96d14', to: '#ffb36b' },
  { slug: 'seed-burst', title: 'Seed Burst', emoji: '🌻', blurb: 'Bloom seeds around a four-seasons allotment.', from: '#ffd23f', to: '#3ddc97' },
  { slug: 'rover-ramble', title: 'Rover Ramble', emoji: '🚙', blurb: 'Tow care crates across five moons.', from: '#8f6bff', to: '#ff9f43' },
  { slug: 'cable-crawler', title: 'Cable Crawler', emoji: '🔌', blurb: 'Crawl into a giant old computer and power it back up.', from: '#1d2440', to: '#3ddc97' },
  { slug: 'petal-post', title: 'Petal Post', emoji: '📮', blurb: 'Deliver petals and requests around four neighbourhoods.', from: '#ff8fab', to: '#7fd3ff' },
  { slug: 'bumper-bubbles', title: 'Bumper Bubbles', emoji: '🎈', blurb: 'Climb a hundred floors trapping grumps in bubbles.', from: '#7fd3ff', to: '#ff6bd5' },
  { slug: 'crate-stack-shuffle', title: 'Crate Stack Shuffle', emoji: '📦', blurb: 'A warehouse robot stacks falling crates into full rows.', from: '#ffb36b', to: '#8f6bff' },
  { slug: 'lamp-lighter-run', title: 'Lamp Lighter Run', emoji: '💡', blurb: 'Climb girders and relight ten street lamps.', from: '#ffd23f', to: '#4b2aa8' },
  { slug: 'dune-digger-dash', title: 'Dune Digger Dash', emoji: '🏜️', blurb: 'Burrow through sand and pop wandering sand-sprites.', from: '#ffcf3f', to: '#c96d14' },
  { slug: 'chessweeper-triple', title: 'Chessweeper: Triple Threat', emoji: '♟️', blurb: 'Chess, Minesweeper and a dodging game on one clock.', path: '/play/chessweeper', from: '#2a1d6b', to: '#46507a' },
  { slug: 'zuzu-showdown', title: 'Zuzu Showdown', emoji: '🥋', blurb: 'A 2D fighter with nine fighters of the Shifting Lands.', path: '/play/zuzu-showdown', from: '#e10600', to: '#ff9f43' },
]

export const ARCADE_HALL_PATH = '/play/arcade'

export function arcadeCabinetUrl(kindRobotsUrl: string, cabinet: ArcadeCabinet): string {
  const base = kindRobotsUrl.replace(/\/$/, '')
  return cabinet.path
    ? `${base}${cabinet.path}`
    : `${base}${ARCADE_HALL_PATH}?game=${encodeURIComponent(cabinet.slug)}`
}

export function arcadeHallUrl(kindRobotsUrl: string): string {
  return `${kindRobotsUrl.replace(/\/$/, '')}${ARCADE_HALL_PATH}`
}

export function findArcadeCabinet(slug: string): ArcadeCabinet | undefined {
  return arcadeCabinets.find(cabinet => cabinet.slug === slug)
}
