// Render the existing Rainbow Butterflies chiptune without changing its score.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { EIGHTH, SCENE_SECONDS, SONG } from '../captainCanopyTheme.ts'

const sampleRate = 44100
const pcm = new Float64Array(Math.round(SONG.length * SCENE_SECONDS * sampleRate))
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
function tone(midi, at, seconds, waveform, volume, limit) {
  const frequency = hz(midi)
  const start = Math.round(at * sampleRate)
  const count = Math.min(Math.round((seconds + .02) * sampleRate), Math.round(limit * sampleRate) - start)
  // Odd harmonics below Nyquist; these are the original square/triangle
  // oscillators, not new notes. Match TinySynth's original gain ramp.
  const harmonics = []
  for (let k = 1; k * frequency < sampleRate / 2; k += 2) {
    harmonics.push([2 * Math.PI * k * frequency / sampleRate,
      waveform === 'square' ? 4 / (Math.PI * k) : 8 * (-1) ** ((k - 1) / 2) / (Math.PI * k) ** 2])
  }
  for (let i = 0; i < count; i++) {
    const envelope = volume * (.0001 / volume) ** Math.min(1, i / (seconds * sampleRate))
    let sample = 0
    for (const [radians, weight] of harmonics) sample += Math.sin(i * radians) * weight
    pcm[start + i] += sample * envelope
  }
}
for (const [i, line] of SONG.entries()) {
  const base = i * SCENE_SECONDS, end = base + SCENE_SECONDS
  let at = base
  for (const word of line.words) {
    tone(word.m, at, word.d * EIGHTH * .9, 'square', .05, end)
    at += word.d * EIGHTH
  }
  for (let q = 0; q < 8; q++) {
    const root = line.chords[q < 4 ? 0 : 1]
    tone(root + (q % 2 ? 12 : 0), base + q * 2 * EIGHTH, EIGHTH * 1.7, 'triangle', .1, end)
    tone(103, base + (q * 2 + 1) * EIGHTH, .025, 'square', .012, end)
  }
}
const samples = Buffer.alloc(pcm.length * 2)
for (const [i, sample] of pcm.entries()) samples.writeInt16LE(Math.round(sample * 32767), i * 2)
const destination = fileURLToPath(new URL('../../server/assets/captain-canopy-v1.mp3', import.meta.url))
const result = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y',
  '-f', 's16le', '-ar', String(sampleRate), '-ac', '1', '-i', 'pipe:0',
  '-af', 'volume=12dB', '-c:a', 'libmp3lame', '-b:a', '64k', destination], { input: samples, stdio: ['pipe', 'inherit', 'inherit'] })
if (result.error) throw result.error
process.exitCode = result.status ?? 1

