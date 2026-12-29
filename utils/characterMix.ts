// Match Kind Robots' duplicate-influences validation without sharing a runtime dependency.
function influenceKey(text: string) {
  return [...new Set(text.toLowerCase().split(/[,;\n]/)
    .map((name) => name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()).filter(Boolean))].sort().join('|')
}

export function nextInfluence(
  choices: readonly string[], current: number | undefined, occupied: readonly string[], random = Math.random,
): number {
  const used = new Set(occupied.map(influenceKey).filter(Boolean))
  const available = choices.flatMap((choice, at) => influenceKey(choice) && !used.has(influenceKey(choice)) ? [at] : [])
  const alternatives = available.filter((at) => at !== current)
  if (alternatives.length) return alternatives[Math.floor(random() * alternatives.length)]!
  return available[0] ?? -1
}