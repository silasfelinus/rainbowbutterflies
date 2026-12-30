// Original Rainbow Butterflies score, shared by the render and the karaoke.
type Word = { w: string; m: number; d: number }
type Line = { title: string; icon: string; chords: [number, number]; words: Word[] }
// Each word: text/midi note/length in eighth notes. Every line is two bars.
function parse(spec: string): Word[] {
  return spec.split(' ').map(chunk => {
    const [w = '', m = '72', d = '1'] = chunk.split('/')
    return { w, m: Number(m), d: Number(d) }
  })
}
export const SONG: Line[] = [
  { title: 'Sundown', icon: '🌇', chords: [48, 45], words: parse('When/67/1 the/72/1 sun/76/2 goes/76/1 down/79/2 and/76/1 the/74/1 bitey/72/2 ones/74/1 fly,/76/4') },
  { title: 'The Count', icon: '🦟', chords: [45, 43], words: parse("Count/69/2 Bitesworth's/72/2 scheming/76/2 with/74/1 a/72/1 glint/71/2 in/69/1 his/71/1 eye!/67/4") },
  { title: 'Swoop', icon: '💨', chords: [41, 48], words: parse('Then/67/1 a/69/1 hero/72/2 swoops/76/2 in/74/1 with/72/1 a/74/1 mesh-woven/76/3 cape!/79/4') },
  { title: 'Hero!', icon: '⭐', chords: [41, 48], words: parse('Captain/79/2 CANOPY!/84/4 Tucked/81/1 in/79/1 tight/76/2 till/74/2 dawn!/72/4') },
  { title: 'Two bucks', icon: '💲', chords: [48, 45], words: parse("Just/67/1 two/72/1 bucks*/76/2 a/76/1 net,/79/2 that's/76/1 the/74/1 Night/72/2 Shift/74/1 deal,/76/4") },
  { title: 'Snug', icon: '😴', chords: [41, 43], words: parse('Snuggled/69/2 up/72/1 safe,/76/2 nearly/74/2 two/72/1 to/71/1 a/72/1 net!*/74/6') },
  { title: 'The crew', icon: '🚚', chords: [41, 48], words: parse('Every/67/2 dollar/69/2 goes/72/1 to/72/1 the/74/1 Against/76/2 Malaria/79/3 crew,/76/4') },
  { title: 'Join!', icon: '🎉', chords: [41, 48], words: parse('Join/76/1 the/76/1 Night/79/1 Shift!/79/1 Captain/79/2 Canopy/84/4 needs/83/2 YOU!/84/4') },
]
export const EIGHTH = 60 / 150 / 2
export const SCENE_SECONDS = 16 * EIGHTH
