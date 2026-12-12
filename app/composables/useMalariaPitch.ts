import { onBeforeUnmount, onMounted, ref } from 'vue'
import { malariaFacts } from '~/data/malariaVibes'

// Everything a vibe needs: the one donation link, the checked facts, and
// whether the visitor asked for less motion. Vibes must read reducedMotion
// before running any JavaScript animation, and keep CSS animations behind
// a prefers-reduced-motion media query.
export function useMalariaPitch() {
  const config = useRuntimeConfig()
  const fundraiserUrl = config.public.fundraiserUrl as string
  const fundraiserLabel = fundraiserUrl.replace(/^https?:\/\//, '')
  const reducedMotion = ref(false)
  let query: MediaQueryList | null = null
  const update = () => {
    reducedMotion.value = Boolean(query?.matches)
  }

  onMounted(() => {
    query = window.matchMedia('(prefers-reduced-motion: reduce)')
    update()
    query.addEventListener('change', update)
  })
  onBeforeUnmount(() => query?.removeEventListener('change', update))

  // Nets and people for a dollar amount, using AMF's own averages.
  function netsFor(dollars: number) {
    return Math.floor(dollars / malariaFacts.netCostUsd)
  }
  function peopleFor(dollars: number) {
    return Math.floor(netsFor(dollars) * malariaFacts.peoplePerNet)
  }

  return { fundraiserUrl, fundraiserLabel, facts: malariaFacts, reducedMotion, netsFor, peopleFor }
}

// A tiny original-tone synth for vibes that beep, boop or sing. Only ever
// starts from a click, so browsers allow it and nobody gets ambushed by audio.
export function useTinySynth() {
  let context: AudioContext | null = null
  function ensure() {
    if (typeof window === 'undefined') return null
    if (!context) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      context = new Ctor()
    }
    if (context.state === 'suspended') void context.resume()
    return context
  }
  function tone(frequency: number, seconds = 0.15, type: OscillatorType = 'square', volume = 0.06, delay = 0) {
    const ctx = ensure()
    if (!ctx) return
    const start = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + seconds + 0.02)
  }
  function stop() {
    void context?.close()
    context = null
  }
  onBeforeUnmount(stop)
  return { tone, stop }
}
