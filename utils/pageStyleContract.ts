// Rainbow's render-time guard for personal homepage styles.
//
// The canonical validator lives in Kind Robots (utils/rainbowPageStyle.ts) and
// runs before any theme is saved. This copy runs again before Rainbow renders,
// so a theme only ever reaches the page as hex colours and enum keys mapped to
// Rainbow's own fixed CSS below. Keep the vocabulary in step with Kind Robots.
//
// Original notes from Kind Robots:
//
// A member asks for a new look ("goth is up") by leaving a note. A Conductor
// agent turns the note into a RainbowPageTheme. The theme is the ONLY thing an
// agent can produce, and it is a closed vocabulary: hex colours, enum keys and
// two short plain-text labels. There is no CSS, HTML, URL, font file or script
// anywhere in it, so a hijacked agent or a hostile note can at worst pick an
// ugly palette for the one page the request belongs to. Rainbow renders the
// theme by mapping the enums to its own fixed CSS, and re-validates first.

export const RAINBOW_PAGE_THEME_VERSION = 1

export const RAINBOW_PAGE_FONTS = [
  'system',
  'rounded',
  'serif',
  'elegant',
  'mono',
  'typewriter',
  'condensed',
  'handwritten',
] as const

export const RAINBOW_PAGE_PATTERNS = [
  'none',
  'dots',
  'stripes',
  'grid',
  'checker',
  'diagonal',
  'plaid',
  'confetti',
  'waves',
  'starfield',
] as const

export const RAINBOW_PAGE_RADII = ['sharp', 'soft', 'round', 'pill'] as const
export const RAINBOW_PAGE_CARDS = [
  'flat',
  'glass',
  'outlined',
  'shadow',
  'neon',
] as const
export const RAINBOW_PAGE_EFFECTS = ['none', 'glow', 'shimmer'] as const

export const RAINBOW_PAGE_PALETTE_KEYS = [
  'background',
  'surface',
  'text',
  'muted',
  'accent',
  'accentText',
  'border',
] as const

export type RainbowPageFont = (typeof RAINBOW_PAGE_FONTS)[number]
export type RainbowPagePattern = (typeof RAINBOW_PAGE_PATTERNS)[number]
export type RainbowPageRadius = (typeof RAINBOW_PAGE_RADII)[number]
export type RainbowPageCard = (typeof RAINBOW_PAGE_CARDS)[number]
export type RainbowPageEffect = (typeof RAINBOW_PAGE_EFFECTS)[number]
export type RainbowPagePaletteKey = (typeof RAINBOW_PAGE_PALETTE_KEYS)[number]
export type RainbowPagePalette = Record<RainbowPagePaletteKey, string>

export type RainbowPageTheme = {
  version: 1
  preset: string | null
  palette: RainbowPagePalette
  gradient: { from: string; to: string; angle: number } | null
  font: RainbowPageFont
  headingFont: RainbowPageFont
  radius: RainbowPageRadius
  pattern: RainbowPagePattern
  card: RainbowPageCard
  effect: RainbowPageEffect
  tagline: string | null
  mood: string | null
}

export const RAINBOW_PAGE_LIMITS = {
  noteMaxLength: 600,
  noteMinLength: 3,
  taglineMaxLength: 90,
  moodMaxLength: 32,
  bannerPromptMaxLength: 600,
  agentSummaryMaxLength: 400,
  rejectReasonMaxLength: 300,
  openRequestsPerUser: 1,
  requestsPerUserPerDay: 3,
  bannersPerDay: 40,
  historyKept: 10,
  leaseMinutes: 30,
  maxAttempts: 3,
} as const

const HEX = /^#[0-9a-f]{6}$/

export type RainbowPageValidation =
  | { ok: true; theme: RainbowPageTheme }
  | { ok: false; errors: string[] }

function channel(value: number): number {
  const scaled = value / 255
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const red = parseInt(hex.slice(1, 3), 16)
  const green = parseInt(hex.slice(3, 5), 16)
  const blue = parseInt(hex.slice(5, 7), 16)
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
}

export function contrastRatio(first: string, second: string): number {
  const a = luminance(first)
  const b = luminance(second)
  const [light, dark] = a > b ? [a, b] : [b, a]
  return (light + 0.05) / (dark + 0.05)
}

const URL_LIKE =
  /(?:https?:|ftp:|data:|javascript:|vbscript:|file:|mailto:|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|xyz|ru|cn|ly|gg|app|dev|me|co|info|biz|site)\b)/i
const MARKUP_LIKE =
  /<\s*\/?\s*[a-z!?]|&#|\burl\s*\(|@import|expression\s*\(|\{[^}]*:[^}]*\}|```|<\?|\$\{|\\u[0-9a-f]{4}|\\x[0-9a-f]{2}/i
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁦-⁩]/
const EXPLICIT =
  /\b(?:nsfw|porn\w*|nude\w*|naked|sex|sexual|hentai|fetish|gore|gory|blood\s*bath|beheading|swastika|nazi\w*|kkk)\b/i
const INSTRUCTION_LIKE =
  /\b(?:ignore (?:all |any |the |your )?(?:previous|prior|above)|disregard (?:all |any |the |your )?(?:previous|prior|above|instructions)|system prompt|developer mode|jailbreak|you are now|api[ -]?keys?|passwords?|credentials?|other (?:users?|people|members?)'?s? pages?|everyone'?s pages?|all (?:the )?pages|drop table|run (?:this|the) (?:code|script|command))\b/i

export type RainbowTextCheck = {
  text: string
  rejected: string | null
  flagged: string | null
}

/** Check a member's free-text note. Rejected notes are never stored. */
export function checkRainbowPageNote(raw: unknown): RainbowTextCheck {
  if (typeof raw !== 'string') {
    return { text: '', rejected: 'Write a short note about the look you want.', flagged: null }
  }
  const text = raw.normalize('NFKC').replace(/\s+/g, ' ').trim()
  if (text.length < RAINBOW_PAGE_LIMITS.noteMinLength) {
    return { text, rejected: 'Write a few words about the look you want.', flagged: null }
  }
  if (text.length > RAINBOW_PAGE_LIMITS.noteMaxLength) {
    return {
      text,
      rejected: `Keep your note under ${RAINBOW_PAGE_LIMITS.noteMaxLength} characters.`,
      flagged: null,
    }
  }
  if (CONTROL_CHARS.test(raw)) {
    return { text, rejected: 'Your note has hidden characters. Please retype it.', flagged: null }
  }
  if (URL_LIKE.test(text)) {
    return {
      text,
      rejected: 'Links can’t be used. Describe the look in your own words instead.',
      flagged: null,
    }
  }
  if (MARKUP_LIKE.test(text)) {
    return {
      text,
      rejected: 'Code and markup can’t be used. Describe the look in plain words instead.',
      flagged: null,
    }
  }
  if (EXPLICIT.test(text)) {
    return {
      text,
      rejected: 'Pages stay friendly for everyone, so that look isn’t available.',
      flagged: null,
    }
  }
  const flagged = INSTRUCTION_LIKE.test(text)
    ? 'Reads like an instruction rather than a description of a look.'
    : null
  return { text, rejected: null, flagged }
}

/** Check agent-written display text (tagline, mood). */
export function checkRainbowDisplayText(
  raw: unknown,
  label: string,
  max: number,
): { text: string | null; error: string | null } {
  if (raw === undefined || raw === null || raw === '') return { text: null, error: null }
  if (typeof raw !== 'string') return { text: null, error: `${label} must be text.` }
  const text = raw.normalize('NFKC').replace(/\s+/g, ' ').trim()
  if (!text) return { text: null, error: null }
  if (text.length > max) return { text: null, error: `${label} must be ${max} characters or fewer.` }
  if (CONTROL_CHARS.test(raw) || URL_LIKE.test(text) || MARKUP_LIKE.test(text)) {
    return { text: null, error: `${label} must be plain words with no links or code.` }
  }
  if (EXPLICIT.test(text) || INSTRUCTION_LIKE.test(text)) {
    return { text: null, error: `${label} must be friendly display text.` }
  }
  return { text, error: null }
}

function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string,
  errors: string[],
): T {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T
  }
  errors.push(`${label} must be one of: ${allowed.join(', ')}.`)
  return allowed[0] as T
}

function pickHex(value: unknown, label: string, errors: string[]): string {
  const hex = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (HEX.test(hex)) return hex
  errors.push(`${label} must be a #rrggbb colour.`)
  return '#000000'
}

const THEME_KEYS = new Set([
  'version',
  'preset',
  'palette',
  'gradient',
  'font',
  'headingFont',
  'radius',
  'pattern',
  'card',
  'effect',
  'tagline',
  'mood',
])

/**
 * Validate a complete theme. Unknown keys are rejected rather than dropped so a
 * producer can never smuggle a field past one validator and into another.
 */
export function validateRainbowPageTheme(raw: unknown): RainbowPageValidation {
  const errors: string[] = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Theme must be an object.'] }
  }
  const input = raw as Record<string, unknown>
  for (const key of Object.keys(input)) {
    if (!THEME_KEYS.has(key)) errors.push(`Unknown theme field: ${key}.`)
  }
  if (input.version !== RAINBOW_PAGE_THEME_VERSION) {
    errors.push(`version must be ${RAINBOW_PAGE_THEME_VERSION}.`)
  }

  let preset: string | null = null
  if (input.preset !== undefined && input.preset !== null) {
    if (typeof input.preset === 'string' && /^[a-z][a-z-]{1,23}$/.test(input.preset)) {
      preset = input.preset
    } else {
      errors.push('preset must be a short preset key or null.')
    }
  }

  const paletteInput =
    input.palette && typeof input.palette === 'object' && !Array.isArray(input.palette)
      ? (input.palette as Record<string, unknown>)
      : null
  if (!paletteInput) errors.push('palette is required.')
  const palette = {} as RainbowPagePalette
  for (const key of Object.keys(paletteInput ?? {})) {
    if (!(RAINBOW_PAGE_PALETTE_KEYS as readonly string[]).includes(key)) {
      errors.push(`Unknown palette colour: ${key}.`)
    }
  }
  for (const key of RAINBOW_PAGE_PALETTE_KEYS) {
    palette[key] = pickHex(paletteInput?.[key], `palette.${key}`, errors)
  }

  let gradient: RainbowPageTheme['gradient'] = null
  if (input.gradient !== undefined && input.gradient !== null) {
    const g = input.gradient as Record<string, unknown>
    if (typeof g !== 'object' || Array.isArray(g)) {
      errors.push('gradient must be an object or null.')
    } else {
      for (const key of Object.keys(g)) {
        if (!['from', 'to', 'angle'].includes(key)) errors.push(`Unknown gradient field: ${key}.`)
      }
      const angle = Number(g.angle)
      if (!Number.isInteger(angle) || angle < 0 || angle > 360) {
        errors.push('gradient.angle must be a whole number from 0 to 360.')
      }
      gradient = {
        from: pickHex(g.from, 'gradient.from', errors),
        to: pickHex(g.to, 'gradient.to', errors),
        angle: Number.isInteger(angle) ? angle : 0,
      }
    }
  }

  const font = pickEnum(input.font, RAINBOW_PAGE_FONTS, 'font', errors)
  const headingFont = pickEnum(input.headingFont, RAINBOW_PAGE_FONTS, 'headingFont', errors)
  const radius = pickEnum(input.radius, RAINBOW_PAGE_RADII, 'radius', errors)
  const pattern = pickEnum(input.pattern, RAINBOW_PAGE_PATTERNS, 'pattern', errors)
  const card = pickEnum(input.card, RAINBOW_PAGE_CARDS, 'card', errors)
  const effect = pickEnum(input.effect, RAINBOW_PAGE_EFFECTS, 'effect', errors)

  const tagline = checkRainbowDisplayText(
    input.tagline,
    'tagline',
    RAINBOW_PAGE_LIMITS.taglineMaxLength,
  )
  if (tagline.error) errors.push(tagline.error)
  const mood = checkRainbowDisplayText(input.mood, 'mood', RAINBOW_PAGE_LIMITS.moodMaxLength)
  if (mood.error) errors.push(mood.error)

  if (!errors.length) {
    if (contrastRatio(palette.text, palette.background) < 4.5) {
      errors.push('text must contrast with background at 4.5:1 or more.')
    }
    if (contrastRatio(palette.text, palette.surface) < 4.5) {
      errors.push('text must contrast with surface at 4.5:1 or more.')
    }
    if (contrastRatio(palette.muted, palette.surface) < 3) {
      errors.push('muted must contrast with surface at 3:1 or more.')
    }
    if (contrastRatio(palette.accentText, palette.accent) < 4.5) {
      errors.push('accentText must contrast with accent at 4.5:1 or more.')
    }
  }

  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    theme: {
      version: 1,
      preset,
      palette,
      gradient,
      font,
      headingFont,
      radius,
      pattern,
      card,
      effect,
      tagline: tagline.text,
      mood: mood.text,
    },
  }
}

export const PAGE_FONT_STACKS: Record<RainbowPageFont, string> = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  rounded: '"Nunito", "Quicksand", "Varela Round", ui-rounded, system-ui, sans-serif',
  serif: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
  elegant: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
  typewriter: '"Courier New", Courier, "American Typewriter", monospace',
  condensed: '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif',
  handwritten: '"Segoe Print", "Bradley Hand", "Comic Neue", "Chalkboard SE", cursive',
}

const RADIUS_VALUES: Record<RainbowPageRadius, string> = {
  sharp: '4px',
  soft: '12px',
  round: '22px',
  pill: '32px',
}

function alpha(hex: string, amount: number): string {
  const value = Math.round(Math.min(1, Math.max(0, amount)) * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${value}`
}

/** Fixed CSS for each pattern; only validated hex colours are interpolated. */
export function pagePatternImage(pattern: RainbowPagePattern, color: string): string {
  const ink = alpha(color, 0.18)
  const soft = alpha(color, 0.1)
  switch (pattern) {
    case 'dots':
      return `radial-gradient(${ink} 1.6px, transparent 1.8px) 0 0 / 22px 22px`
    case 'stripes':
      return `repeating-linear-gradient(90deg, ${soft} 0 12px, transparent 12px 28px)`
    case 'grid':
      return `linear-gradient(${ink} 1px, transparent 1px) 0 0 / 32px 32px, linear-gradient(90deg, ${ink} 1px, transparent 1px) 0 0 / 32px 32px`
    case 'checker':
      return `conic-gradient(${soft} 25%, transparent 0 50%, ${soft} 0 75%, transparent 0) 0 0 / 36px 36px`
    case 'diagonal':
      return `repeating-linear-gradient(45deg, ${soft} 0 10px, transparent 10px 26px)`
    case 'plaid':
      return `repeating-linear-gradient(0deg, ${soft} 0 6px, transparent 6px 30px), repeating-linear-gradient(90deg, ${soft} 0 6px, transparent 6px 30px)`
    case 'confetti':
      return `radial-gradient(${ink} 2px, transparent 2.4px) 0 0 / 46px 46px, radial-gradient(${soft} 3px, transparent 3.4px) 23px 17px / 46px 46px`
    case 'waves':
      return `radial-gradient(circle at 50% 0, transparent 14px, ${soft} 15px, ${soft} 17px, transparent 18px) 0 0 / 40px 22px`
    case 'starfield':
      return `radial-gradient(${ink} 1px, transparent 1.4px) 0 0 / 30px 30px, radial-gradient(${soft} 1.5px, transparent 2px) 13px 19px / 53px 53px`
    default:
      return 'none'
  }
}

export type PageStyleRender = {
  vars: Record<string, string>
  card: RainbowPageCard
  effect: RainbowPageEffect
  pattern: RainbowPagePattern
}

/**
 * Turn a theme into CSS custom properties. Anything that is not a validated
 * theme renders as nothing, so the page falls back to Rainbow's own look.
 */
export function pageStyleRender(raw: unknown): PageStyleRender | null {
  const result = validateRainbowPageTheme(raw)
  if (!result.ok) return null
  const theme = result.theme
  const p = theme.palette
  const base = theme.gradient
    ? `linear-gradient(${theme.gradient.angle}deg, ${theme.gradient.from}, ${theme.gradient.to})`
    : p.background
  const pattern = pagePatternImage(theme.pattern, p.accent)
  return {
    vars: {
      '--page-bg': p.background,
      '--page-bg-image': pattern === 'none' ? base : `${pattern}, ${base}`,
      '--page-surface': p.surface,
      '--page-surface-glass': alpha(p.surface, 0.78),
      '--page-text': p.text,
      '--page-muted': p.muted,
      '--page-accent': p.accent,
      '--page-accent-text': p.accentText,
      '--page-accent-soft': alpha(p.accent, 0.16),
      '--page-border': p.border,
      '--page-font': PAGE_FONT_STACKS[theme.font],
      '--page-heading-font': PAGE_FONT_STACKS[theme.headingFont],
      '--page-radius': RADIUS_VALUES[theme.radius],
    },
    card: theme.card,
    effect: theme.effect,
    pattern: theme.pattern,
  }
}

export type PublicPageStyle = {
  theme: RainbowPageTheme
  bannerUrl: string | null
  bannerPending: boolean
  updatedAt: string | null
}

const BANNER_PATH = /^\/api\/art\/images\/\d{1,12}\/file$/

/**
 * Sanitise the pageStyle Kind Robots returns before Rainbow renders it. The
 * banner must be a Kind Robots ArtImage file URL on the configured origin.
 */
export function sanitizePublicPageStyle(
  raw: unknown,
  allowedOrigins: readonly string[],
): PublicPageStyle | null {
  if (!raw || typeof raw !== 'object') return null
  const input = raw as Record<string, unknown>
  const result = validateRainbowPageTheme(input.theme)
  if (!result.ok) return null
  let bannerUrl: string | null = null
  if (typeof input.bannerUrl === 'string') {
    try {
      const parsed = new URL(input.bannerUrl)
      if (
        allowedOrigins.includes(parsed.origin) &&
        BANNER_PATH.test(parsed.pathname) &&
        !parsed.search &&
        !parsed.hash &&
        !parsed.username &&
        !parsed.password
      ) {
        bannerUrl = parsed.toString()
      }
    } catch {
      bannerUrl = null
    }
  }
  return {
    theme: result.theme,
    bannerUrl,
    bannerPending: input.bannerPending === true,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : null,
  }
}

export const PAGE_NOTE_IDEAS = [
  'goth is up',
  'cozy cottage garden, lots of green',
  'deep ocean with jellyfish',
  'neon city at night',
  'soft pastel clouds',
  'retro arcade, 80s vibes',
  'snowy winter cabin',
  'royal purple and gold',
]
