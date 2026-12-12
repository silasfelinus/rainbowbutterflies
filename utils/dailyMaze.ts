// The daily maze: one maze per Pacific day, the same for everyone.
//
// From the Kind Daily Maze pitch in Conductor (pitches/daily/2026-10-03): a
// seeded maze, no server, nothing to download. The butterfly carries a bed net
// from the top-left corner to the village in the bottom-right.

export const MAZE_SIZE = 9

/** Open sides of a cell. */
export const N = 1
export const E = 2
export const S = 4
export const W = 8

export type Direction = 'up' | 'right' | 'down' | 'left'

const STEP: Record<Direction, { dx: number; dy: number; side: number; back: number }> = {
  up: { dx: 0, dy: -1, side: N, back: S },
  right: { dx: 1, dy: 0, side: E, back: W },
  down: { dx: 0, dy: 1, side: S, back: N },
  left: { dx: -1, dy: 0, side: W, back: E },
}

export type Maze = {
  day: string
  size: number
  /** cells[y][x] is a bitmask of open sides. */
  cells: number[][]
  /** Fewest moves from start to the village. */
  par: number
}

function hashSeed(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++)
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193)
  return value >>> 0
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A perfect maze (one path between any two cells) for the given day. */
export function dailyMaze(day: string, size = MAZE_SIZE): Maze {
  const random = mulberry32(hashSeed(`rainbow-daily-maze|${day}`))
  const cells = Array.from({ length: size }, () => Array<number>(size).fill(0))
  const seen = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
  const stack: [number, number][] = [[0, 0]]
  seen[0]![0] = true
  const directions = Object.keys(STEP) as Direction[]

  while (stack.length) {
    const [x, y] = stack[stack.length - 1]!
    const options = directions.filter(direction => {
      const nx = x + STEP[direction].dx
      const ny = y + STEP[direction].dy
      return nx >= 0 && ny >= 0 && nx < size && ny < size && !seen[ny]![nx]
    })
    if (!options.length) {
      stack.pop()
      continue
    }
    const direction = options[Math.floor(random() * options.length)]!
    const step = STEP[direction]
    const nx = x + step.dx
    const ny = y + step.dy
    cells[y]![x]! |= step.side
    cells[ny]![nx]! |= step.back
    seen[ny]![nx] = true
    stack.push([nx, ny])
  }

  return { day, size, cells, par: shortestPath(cells, size) }
}

function shortestPath(cells: number[][], size: number): number {
  const distance = Array.from({ length: size }, () => Array<number>(size).fill(-1))
  distance[0]![0] = 0
  const queue: [number, number][] = [[0, 0]]
  while (queue.length) {
    const [x, y] = queue.shift()!
    for (const step of Object.values(STEP)) {
      if (!(cells[y]![x]! & step.side)) continue
      const nx = x + step.dx
      const ny = y + step.dy
      if (distance[ny]![nx] !== -1) continue
      distance[ny]![nx] = distance[y]![x]! + 1
      queue.push([nx, ny])
    }
  }
  return distance[size - 1]![size - 1]!
}

/** Where a move lands, or null when a wall is in the way. */
export function moveInMaze(maze: Maze, x: number, y: number, direction: Direction): { x: number; y: number } | null {
  const step = STEP[direction]
  const cell = maze.cells[y]?.[x] ?? 0
  if ((cell & step.side) === 0) return null
  return { x: x + step.dx, y: y + step.dy }
}

export function isAtVillage(maze: Maze, x: number, y: number): boolean {
  return x === maze.size - 1 && y === maze.size - 1
}

/** A spoiler-free result line people can paste anywhere. */
export function mazeShareText(day: string, moves: number, par: number): string {
  const rating = moves <= par ? '🌟 perfect flight' : moves <= par + 6 ? '🦋 smooth flight' : '🌀 scenic route'
  return `Rainbow Butterflies daily maze ${day}: ${moves} moves (par ${par}) ${rating}`
}
