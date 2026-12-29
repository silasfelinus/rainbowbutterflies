// The colors a character's card wears, the way Kind Robots gives every card in
// its galleries a theme of its own (kind_robots: utils/entityTheme.ts). The id
// picks it, so a card looks the same everywhere and neighbors differ.

type CardTheme = { from: string; to: string; body: string; ink: string; chip: string }

export const CARD_THEMES: readonly CardTheme[] = [
  { from: '#ff7ab8', to: '#ffb14a', body: '#fff5fa', ink: '#3b1030', chip: '#ffd3e6' },
  { from: '#2fc6f2', to: '#5fe3b8', body: '#effcff', ink: '#06303f', chip: '#c4f0fb' },
  { from: '#5b3df5', to: '#ff5c9e', body: '#1d1440', ink: '#f6f0ff', chip: '#3d2d7a' },
  { from: '#ffd83d', to: '#ff9a3d', body: '#fffbe8', ink: '#3d2600', chip: '#ffe99a' },
  { from: '#2fd596', to: '#b9ee4f', body: '#f1fdf0', ink: '#0b3524', chip: '#c5f3d0' },
  { from: '#a06bff', to: '#ff8fd0', body: '#f8f1ff', ink: '#2c1252', chip: '#e3d0ff' },
  { from: '#ff5a3c', to: '#ffb02e', body: '#2f1310', ink: '#fff1e6', chip: '#5f2a20' },
  { from: '#7aa8ff', to: '#9be7ff', body: '#f0f6ff', ink: '#11284f', chip: '#cfe0ff' },
  { from: '#ff8a73', to: '#ff5c9e', body: '#fff3ef', ink: '#40130f', chip: '#ffd5c9' },
  { from: '#3f9b58', to: '#e0c341', body: '#15301f', ink: '#effbe9', chip: '#2a573d' },
  { from: '#c2417c', to: '#7b2ff7', body: '#fdf0f7', ink: '#3a0f33', chip: '#f3c9e0' },
  { from: '#0fa3b1', to: '#1b5d8c', body: '#0c2a3a', ink: '#e8fbff', chip: '#184a60' },
]

/** One card's colors, as the CSS variables. */
export function cardColors(id: number): Record<string, string> {
  const theme = CARD_THEMES[Math.abs(Math.trunc(id)) % CARD_THEMES.length]!
  return Object.fromEntries(Object.entries(theme).map(([name, color]) => [`--card-${name}`, color]))
}
