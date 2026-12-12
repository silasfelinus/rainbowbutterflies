// The shape of a secret pitch style. Types and the fact-token filler only:
// the styles themselves live in server-only data and reach a browser
// one at a time, only after a visitor has found that style.

export type SecretFont =
  | 'serif'
  | 'sans'
  | 'mono'
  | 'rounded'
  | 'display'
  | 'hand'
  | 'slab'
  | 'condensed'

export type SecretBackdrop =
  | 'plain'
  | 'stars'
  | 'stripes'
  | 'dots'
  | 'grain'
  | 'grid'
  | 'waves'
  | 'checker'
  | 'scanlines'
  | 'sunburst'
  | 'paper'
  | 'bubbles'

export type SecretCardsMechanic = {
  kind: 'cards'
  prompt: string
  cards: Array<{ front: string; label: string; back: string }>
}

export type SecretChoicesMechanic = {
  kind: 'choices'
  prompt: string
  // Scene ids map to a line and the options that follow it. An option whose
  // next is 'end' finishes the scene play. 'start' is where it begins.
  scenes: Record<
    string,
    { speaker?: string; text: string; options: Array<{ label: string; next: string }> }
  >
}

export type SecretCatchMechanic = {
  kind: 'catch'
  prompt: string
  target: string
  caught: string
  goal: number
  cheers: string[]
}

export type SecretChargeMechanic = {
  kind: 'charge'
  prompt: string
  action: string
  goal: number
  stages: string[]
}

export type SecretSliderMechanic = {
  kind: 'slider'
  prompt: string
  label: string
  min: number
  max: number
  step: number
  start: number
  lines: string[]
  confirm: string
}

export type SecretRevealMechanic = {
  kind: 'reveal'
  prompt: string
  tile: string
  columns: number
  rows: number
  hidden: string
  caption: string
}

export type SecretSequenceMechanic = {
  kind: 'sequence'
  prompt: string
  steps: Array<{ icon: string; label: string }>
  wrong: string
}

export type SecretDialMechanic = {
  kind: 'dial'
  prompt: string
  stations: Array<{ label: string; line: string }>
}

export type SecretStampMechanic = {
  kind: 'stamp'
  prompt: string
  stamp: string
  spots: Array<{ icon: string; label: string; line: string }>
}

export type SecretMechanic =
  | SecretCardsMechanic
  | SecretChoicesMechanic
  | SecretCatchMechanic
  | SecretChargeMechanic
  | SecretSliderMechanic
  | SecretRevealMechanic
  | SecretSequenceMechanic
  | SecretDialMechanic
  | SecretStampMechanic

export type SecretVibeSpec = {
  slug: string
  name: string
  emoji: string
  tagline: string
  // Words a visitor might type for this style. Matched forgivingly on the server.
  aliases: string[]
  palette: {
    from: string
    to: string
    ink: string
    accent: string
    card: string
    cardInk: string
  }
  font: SecretFont
  backdrop: SecretBackdrop
  eyebrow: string
  title: string
  intro: string[]
  mechanic: SecretMechanic
  finale: { title: string; lines: string[]; button: string }
}

// What the picker shows for a found style.
export type SecretVibeTile = Pick<
  SecretVibeSpec,
  'slug' | 'name' | 'emoji' | 'tagline'
> & {
  from: string
  to: string
  ink: string
  unlockedOn: string
}

// What a found style's page receives.
export type SecretVibePage = Omit<SecretVibeSpec, 'aliases'> & { unlockedOn: string }

// Facts reach a secret style only through these tokens, so copy can never
// carry a made-up number. Slider lines may also use {dollars}, {nets} and
// {people}.
export const SECRET_FACT_TOKENS = [
  'netCost',
  'cases',
  'deaths',
  'deathsYear',
  'africaShare',
  'livesSaved',
  'who',
  'peoplePerNet',
  'raised',
  'fundraiserNets',
  'since',
  'fundraiser',
] as const
export const SECRET_SLIDER_TOKENS = ['dollars', 'nets', 'people'] as const

export type SecretFacts = {
  netCostLabel: string
  casesPerYear: string
  deathsPerYear: string
  deathsYear: string
  africaShare: string
  livesSavedByTools: string
  whoSource: string
  peoplePerNet: number
  fundraiserRaised: string
  fundraiserNets: number
  fundraiserSince: string
  fundraiserName: string
}

export function fillSecretTokens(
  text: string,
  facts: SecretFacts,
  extra: Partial<Record<(typeof SECRET_SLIDER_TOKENS)[number], string | number>> = {},
): string {
  const values: Record<string, string | number> = {
    netCost: facts.netCostLabel,
    cases: facts.casesPerYear,
    deaths: facts.deathsPerYear,
    deathsYear: facts.deathsYear,
    africaShare: facts.africaShare,
    livesSaved: facts.livesSavedByTools,
    who: facts.whoSource,
    peoplePerNet: facts.peoplePerNet,
    raised: facts.fundraiserRaised,
    fundraiserNets: facts.fundraiserNets,
    since: facts.fundraiserSince,
    fundraiser: facts.fundraiserName,
    ...extra,
  }
  return text.replace(/\{([a-zA-Z]+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  )
}

export function secretTokensIn(text: string): string[] {
  return [...text.matchAll(/\{([a-zA-Z]+)\}/g)].map((match) => match[1]!)
}
