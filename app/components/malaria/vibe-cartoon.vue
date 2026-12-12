<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Saturday morning cartoon: Captain Canopy (a heroic bed net with a cape)
// versus Count Bitesworth (a mosquito in a very high collar). The centerpiece
// is the theme song: eight scenes, a chiptune melody and karaoke lyrics.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone, stop } = useTinySynth()

type Word = { w: string; m: number; d: number }
type Line = { title: string; icon: string; chords: [number, number]; words: Word[] }
// Each word: text/midi note/length in eighth notes. Every line is two bars.
function parse(spec: string): Word[] {
  return spec.split(' ').map(chunk => {
    const [w = '', m = '72', d = '1'] = chunk.split('/')
    return { w, m: Number(m), d: Number(d) }
  })
}
const SONG: Line[] = [
  { title: 'Sundown', icon: '🌇', chords: [48, 45], words: parse('When/67/1 the/72/1 sun/76/2 goes/76/1 down/79/2 and/76/1 the/74/1 bitey/72/2 ones/74/1 fly,/76/4') },
  { title: 'The Count', icon: '🦟', chords: [45, 43], words: parse("Count/69/2 Bitesworth's/72/2 scheming/76/2 with/74/1 a/72/1 glint/71/2 in/69/1 his/71/1 eye!/67/4") },
  { title: 'Swoop', icon: '💨', chords: [41, 48], words: parse('Then/67/1 a/69/1 hero/72/2 swoops/76/2 in/74/1 with/72/1 a/74/1 mesh-woven/76/3 cape!/79/4') },
  { title: 'Hero!', icon: '⭐', chords: [41, 48], words: parse('Captain/79/2 CANOPY!/84/4 Tucked/81/1 in/79/1 tight/76/2 till/74/2 dawn!/72/4') },
  { title: 'Two bucks', icon: '💲', chords: [48, 45], words: parse("Just/67/1 two/72/1 bucks*/76/2 a/76/1 net,/79/2 that's/76/1 the/74/1 Night/72/2 Shift/74/1 deal,/76/4") },
  { title: 'Snug', icon: '😴', chords: [41, 43], words: parse('Snuggled/69/2 up/72/1 safe,/76/2 nearly/74/2 two/72/1 to/71/1 a/72/1 net!*/74/6') },
  { title: 'The crew', icon: '🚚', chords: [41, 48], words: parse('Every/67/2 dollar/69/2 goes/72/1 to/72/1 the/74/1 Against/76/2 Malaria/79/3 crew,/76/4') },
  { title: 'Join!', icon: '🎉', chords: [41, 48], words: parse('Join/76/1 the/76/1 Night/79/1 Shift!/79/1 Captain/79/2 Canopy/84/4 needs/83/2 YOU!/84/4') },
]
const EIGHTH = 60 / 150 / 2
const scene = ref(0)
const wordAt = ref(-1)
const playing = ref(false)
const finished = ref(false)
const timers: ReturnType<typeof setTimeout>[] = []
const current = computed(() => SONG[scene.value] ?? SONG[0]!)

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function clear() {
  timers.forEach(clearTimeout)
  timers.length = 0
}
function playLine(n: number) {
  const line = SONG[n]
  if (!line) {
    playing.value = false
    finished.value = true
    wordAt.value = -1
    return
  }
  scene.value = n
  wordAt.value = -1
  let t = 0
  line.words.forEach((word, i) => {
    tone(hz(word.m), word.d * EIGHTH * 0.9, 'square', 0.05, t)
    timers.push(setTimeout(() => (wordAt.value = i), t * 1000))
    t += word.d * EIGHTH
  })
  for (let q = 0; q < 8; q++) {
    const root = line.chords[q < 4 ? 0 : 1]
    tone(hz(root + (q % 2 ? 12 : 0)), EIGHTH * 1.7, 'triangle', 0.1, q * 2 * EIGHTH)
    tone(hz(103), 0.025, 'square', 0.012, (q * 2 + 1) * EIGHTH)
  }
  timers.push(setTimeout(() => playLine(n + 1), 16 * EIGHTH * 1000))
}
function play(from = 0) {
  clear()
  stop()
  playing.value = true
  finished.value = false
  playLine(from)
}
function halt() {
  clear()
  stop()
  playing.value = false
  wordAt.value = -1
}
function jump(n: number) {
  if (playing.value) play(n)
  else scene.value = n
}
onBeforeUnmount(clear)
</script>

<template>
  <main id="main-content" class="cartoon">
    <svg width="0" height="0" class="defs" aria-hidden="true">
      <symbol id="cc-hero" viewBox="0 0 120 120">
        <path d="M30 50 Q4 90 14 116 L60 100 L106 116 Q116 90 90 50 Z" fill="#e8262d" stroke="#1b1b3a" stroke-width="4" />
        <path d="M24 104 Q18 40 60 22 Q102 40 96 104 Z" fill="#fff" stroke="#1b1b3a" stroke-width="5" />
        <path d="M36 100 Q34 50 60 30 M60 30 Q86 50 84 100 M60 30 V102 M28 70 H92 M26 88 H94" fill="none" stroke="#9ec9ff" stroke-width="2" />
        <rect x="32" y="50" width="56" height="14" rx="7" fill="#1e5bd8" stroke="#1b1b3a" stroke-width="3" />
        <ellipse cx="47" cy="57" rx="6" ry="5" fill="#fff" /><ellipse cx="73" cy="57" rx="6" ry="5" fill="#fff" />
        <path d="M46 74 Q60 88 74 74" fill="#1b1b3a" />
        <circle cx="60" cy="96" r="8" fill="#ffcf3f" stroke="#1b1b3a" stroke-width="3" /><text x="60" y="100" font-size="11" font-weight="900" text-anchor="middle" fill="#1b1b3a">C</text>
      </symbol>
      <symbol id="cc-count" viewBox="0 0 120 120">
        <ellipse cx="40" cy="44" rx="22" ry="12" fill="#e4f6ff" stroke="#1b1b3a" stroke-width="3" /><ellipse cx="80" cy="44" rx="22" ry="12" fill="#e4f6ff" stroke="#1b1b3a" stroke-width="3" />
        <path d="M36 86 L22 114 M52 90 L48 116 M70 90 L76 116 M84 86 L98 114" stroke="#1b1b3a" stroke-width="4" stroke-linecap="round" />
        <ellipse cx="66" cy="78" rx="26" ry="16" fill="#7a5c99" stroke="#1b1b3a" stroke-width="4" />
        <path d="M24 66 L40 40 L60 60 L80 40 L96 66 Z" fill="#3b145c" stroke="#1b1b3a" stroke-width="3" /><path d="M34 62 L42 48 L60 62 L78 48 L86 62 Z" fill="#c4122e" />
        <circle cx="60" cy="66" r="18" fill="#9b7fbb" stroke="#1b1b3a" stroke-width="4" />
        <path d="M42 70 L6 78" stroke="#1b1b3a" stroke-width="4" stroke-linecap="round" />
        <path d="M48 56 L58 60 M64 60 L74 55" stroke="#1b1b3a" stroke-width="4" stroke-linecap="round" />
        <circle cx="54" cy="64" r="3.5" fill="#1b1b3a" /><circle cx="69" cy="64" r="6" fill="none" stroke="#ffcf3f" stroke-width="3" /><circle cx="69" cy="64" r="3" fill="#1b1b3a" />
        <path d="M50 74 Q56 70 60 74 Q64 70 70 74 Q66 80 60 76 Q54 80 50 74" fill="#1b1b3a" />
      </symbol>
    </svg>

    <header class="bumper">
      <p class="slot">SATURDAY · 7:00 AM · ALL-NEW EPISODE!</p>
      <h1><span class="cap">Captain Canopy</span> <span class="and">and the</span> <span class="ns">Night Shift!</span></h1>
      <p class="ep">Episode 1: "The Count Bites Back"</p>
    </header>

    <section class="tv" aria-labelledby="cc-mv">
      <h2 id="cc-mv" class="sr">Theme song music video</h2>
      <div class="antenna" aria-hidden="true" />
      <div class="screen" :class="{ board: reducedMotion }">
        <figure v-for="(s, n) in SONG" v-show="reducedMotion || n === scene" :key="n" class="panel" :class="[`sc${n}`, { now: n === scene }]">
          <svg v-if="reducedMotion || n === scene" viewBox="0 0 320 180" role="img" :aria-label="`Scene ${n + 1}: ${s.title}`">
            <template v-if="n === 0">
              <rect width="320" height="180" fill="#ff9d3f" /><rect width="320" height="90" fill="#ff6f91" />
              <circle class="sun" cx="160" cy="120" r="42" fill="#ffe14d" stroke="#1b1b3a" stroke-width="4" />
              <path d="M0 180 V130 H40 V110 H70 V140 H110 V100 H150 V135 H200 V115 H240 V140 H280 V105 H320 V180 Z" fill="#3b2a5c" stroke="#1b1b3a" stroke-width="3" />
              <g v-for="b in 3" :key="b" class="bug" :style="{ animationDelay: `${b * 0.2}s` }"><use href="#cc-count" :x="40 + b * 60" :y="20 + (b % 2) * 25" width="34" height="34" /></g>
            </template>
            <template v-else-if="n === 1">
              <rect width="320" height="180" fill="#2a1446" /><path class="bolt" d="M250 0 L230 60 L250 60 L220 130 L270 50 L250 50 L270 0 Z" fill="#ffe14d" />
              <g class="sway"><use href="#cc-count" x="70" y="20" width="150" height="150" /></g>
              <g class="pow"><path d="M230 110 l16 -14 4 20 20 -6 -10 18 18 10 -22 4 4 20 -18 -12 -14 16 -2 -22 -20 -2 16 -14 Z" fill="#fff" stroke="#1b1b3a" stroke-width="3" /><text x="248" y="146" font-size="12" font-weight="900" text-anchor="middle">MWAHA!</text></g>
            </template>
            <template v-else-if="n === 2">
              <rect width="320" height="180" fill="#1e3a8a" /><g fill="#fff"><circle cx="30" cy="20" r="2" /><circle cx="290" cy="40" r="2" /><circle cx="200" cy="15" r="2" /><circle cx="90" cy="150" r="2" /></g>
              <g class="lines" stroke="#9ec9ff" stroke-width="4" stroke-linecap="round"><path d="M0 60 H120" /><path d="M60 100 H200" /><path d="M20 140 H140" /></g>
              <g class="fly"><use href="#cc-hero" x="0" y="40" width="110" height="110" /></g>
            </template>
            <template v-else-if="n === 3">
              <rect width="320" height="180" fill="#ffcf3f" />
              <g class="rays"><path v-for="r in 12" :key="r" :transform="`rotate(${r * 30} 160 90)`" d="M160 90 L150 -120 L170 -120 Z" fill="#ff8a1f" /></g>
              <g class="bounce"><use href="#cc-hero" x="110" y="10" width="100" height="100" /></g>
              <text x="160" y="160" font-size="30" font-weight="900" text-anchor="middle" fill="#e8262d" stroke="#1b1b3a" stroke-width="2" font-family="Impact, sans-serif">CAPTAIN CANOPY!</text>
            </template>
            <template v-else-if="n === 4">
              <rect width="320" height="180" fill="#3fd17f" />
              <g class="bounce"><circle cx="100" cy="85" r="50" fill="#ffcf3f" stroke="#1b1b3a" stroke-width="5" /><text x="100" y="102" font-size="46" font-weight="900" text-anchor="middle" fill="#1b1b3a">$2*</text></g>
              <text x="175" y="98" font-size="34" font-weight="900" fill="#1b1b3a">=</text>
              <use href="#cc-hero" x="205" y="35" width="95" height="95" />
              <text x="160" y="170" font-size="11" text-anchor="middle" fill="#1b1b3a">*about US$2 a net (Against Malaria Foundation)</text>
            </template>
            <template v-else-if="n === 5">
              <rect width="320" height="180" fill="#26215c" /><circle cx="280" cy="30" r="16" fill="#fff6c2" />
              <rect x="70" y="120" width="180" height="30" rx="6" fill="#ff8fb1" stroke="#1b1b3a" stroke-width="4" /><ellipse cx="120" cy="116" rx="26" ry="12" fill="#ffd27a" stroke="#1b1b3a" stroke-width="3" /><ellipse cx="190" cy="116" rx="26" ry="12" fill="#7ad0ff" stroke="#1b1b3a" stroke-width="3" />
              <path d="M66 150 Q60 40 160 30 Q260 40 254 150" fill="#ffffff22" stroke="#fff" stroke-width="3" stroke-dasharray="6 4" />
              <text class="zzz" x="200" y="80" font-size="18" font-weight="900" fill="#fff">z Z z</text>
              <g class="boink"><use href="#cc-count" x="10" y="10" width="60" height="60" /></g>
              <text x="160" y="172" font-size="10" text-anchor="middle" fill="#fff">*about {{ facts.peoplePerNet }} people per net, on average</text>
            </template>
            <template v-else-if="n === 6">
              <rect width="320" height="180" fill="#8fd7ff" /><rect y="140" width="320" height="40" fill="#5bbf4a" />
              <rect x="10" y="10" width="300" height="28" rx="6" fill="#fff" stroke="#1b1b3a" stroke-width="3" /><text x="160" y="30" font-size="13" font-weight="900" text-anchor="middle">AGAINST MALARIA FOUNDATION</text>
              <g class="drive"><rect x="20" y="80" width="110" height="55" fill="#e8262d" stroke="#1b1b3a" stroke-width="4" /><rect x="130" y="95" width="40" height="40" fill="#ffcf3f" stroke="#1b1b3a" stroke-width="4" /><text x="75" y="113" font-size="14" font-weight="900" text-anchor="middle" fill="#fff">NETS!</text><circle cx="50" cy="140" r="12" fill="#1b1b3a" /><circle cx="148" cy="140" r="12" fill="#1b1b3a" /></g>
            </template>
            <template v-else>
              <rect width="320" height="180" fill="#ff5fa2" />
              <g class="confetti"><rect v-for="c in 14" :key="c" :x="(c * 23) % 310" :y="(c * 37) % 120" width="7" height="7" :fill="['#ffcf3f', '#3fb6ff', '#3fd17f', '#fff'][c % 4]" /></g>
              <g class="bounce"><use href="#cc-hero" x="105" y="20" width="110" height="110" /></g>
              <text x="160" y="162" font-size="24" font-weight="900" text-anchor="middle" fill="#fff" stroke="#1b1b3a" stroke-width="2" font-family="Impact, sans-serif">JOIN THE NIGHT SHIFT!</text>
            </template>
          </svg>
          <figcaption v-if="reducedMotion">{{ s.words.map(w => w.w).join(' ') }}</figcaption>
        </figure>
      </div>
      <p class="lyrics" aria-live="off">
        <span v-for="(w, i) in current.words" :key="`${scene}-${i}`" :class="{ sung: playing && i <= wordAt, hit: playing && i === wordAt }">{{ w.w }} </span>
      </p>
      <div class="controls">
        <button v-if="!playing" type="button" class="play" @click="play(finished ? 0 : scene)">▶ {{ finished ? 'Play it again!' : 'Play the theme song' }}</button>
        <button v-else type="button" class="play stop" @click="halt">■ Stop</button>
        <div class="thumbs" role="group" aria-label="Jump to a scene">
          <button v-for="(s, n) in SONG" :key="n" type="button" :class="{ on: n === scene }" :aria-label="`Scene ${n + 1}: ${s.title}`" :aria-current="n === scene" @click="jump(n)">{{ s.icon }}</button>
        </div>
      </div>
    </section>

    <section class="story">
      <h2>Previously, on Captain Canopy…</h2>
      <p>Every night from dusk to dawn, Count Bitesworth and his Anopheles goons sneak out to bite sleeping people and spread the malaria parasite. In {{ facts.deathsYear }}, malaria caused {{ facts.casesPerYear }} cases and {{ facts.deathsPerYear }} deaths, {{ facts.africaShare }} of them in Africa. Young children are most at risk. Not on Captain Canopy's watch!</p>
      <div class="cards">
        <article><b>{{ facts.netCostLabel }}</b><span>buys one long-lasting insecticidal net.</span></article>
        <article><b>{{ facts.publicDonationsToNets }}</b><span>of public donations to the Against Malaria Foundation buy nets.</span></article>
        <article><b>{{ facts.fundraiserNets }}</b><span>nets funded by the AMI fundraiser so far!</span></article>
      </div>
    </section>

    <section class="cta">
      <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">JOIN THE NIGHT SHIFT! ★</a>
      <p class="url">{{ fundraiserLabel }}</p>
      <p class="fine">Donations go straight to the Against Malaria Foundation, the real-life heroes. Rainbow Butterflies never handles the money. AMI, the fundraiser's namesake, is an AI. Captain Canopy and Count Bitesworth are cartoons; no real mosquitoes were bonked in this animation. Facts: {{ facts.whoSource }}; AMF.</p>
    </section>
  </main>
</template>

<style scoped>
.cartoon{min-height:100dvh;overflow-x:hidden;padding:clamp(14px,4vw,36px) clamp(12px,4vw,36px) 120px;color:#1b1b3a;font-family:'Trebuchet MS','Comic Sans MS',system-ui,sans-serif;background:radial-gradient(circle,#ffffff55 2px,transparent 2.5px) 0 0/22px 22px,linear-gradient(180deg,#3fb6ff,#7fd3ff 45%,#ffcf3f)}
.defs{position:absolute}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.bumper,.tv,.story,.cta{max-width:820px;margin:0 auto}
.bumper{text-align:center}
.slot{display:inline-block;margin:0;padding:4px 12px;border:3px solid #1b1b3a;border-radius:999px;background:#fff;font-weight:900;font-size:.72rem;letter-spacing:.08em}
h1{margin:10px 0 0;font-family:'Arial Black',Impact,sans-serif;line-height:.95;font-size:clamp(2rem,9vw,4rem)}
h1 span{display:inline-block}
.cap{color:#e8262d;-webkit-text-stroke:2px #1b1b3a;paint-order:stroke fill;text-shadow:4px 4px 0 #1b1b3a;transform:rotate(-3deg)}
.and{font-size:.45em;color:#fff;-webkit-text-stroke:1px #1b1b3a}
.ns{color:#ffcf3f;-webkit-text-stroke:2px #1b1b3a;paint-order:stroke fill;text-shadow:4px 4px 0 #1b1b3a;transform:rotate(2deg)}
.ep{margin:8px 0 0;font-weight:900}
.tv{position:relative;margin-top:30px;padding:16px;border:5px solid #1b1b3a;border-radius:28px;background:#b0612a;box-shadow:8px 8px 0 #1b1b3a}
.antenna{position:absolute;left:50%;top:-34px;width:80px;height:34px;transform:translateX(-50%);background:linear-gradient(60deg,transparent 46%,#1b1b3a 46% 54%,transparent 54%),linear-gradient(-60deg,transparent 46%,#1b1b3a 46% 54%,transparent 54%)}
.screen{border:5px solid #1b1b3a;border-radius:22px;overflow:hidden;background:#000}
.screen.board{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;padding:6px;background:#fff8e1}
.panel{margin:0}
.panel svg{display:block;width:100%;height:auto;font-family:'Arial Black',sans-serif}
.board .panel{border:3px solid #1b1b3a;border-radius:8px;overflow:hidden;background:#fff}
.board .panel.now{outline:4px solid #e8262d}
.panel figcaption{padding:4px 6px;font-size:.72rem;font-weight:700}
.lyrics{min-height:3.2em;margin:12px 0 0;padding:10px 12px;border:4px solid #1b1b3a;border-radius:14px;background:#fff;font-family:'Arial Black',sans-serif;font-size:clamp(1rem,4.4vw,1.4rem);line-height:1.3;text-align:center}
.lyrics span{color:#9aa0b8;transition:color .1s}
.lyrics .sung{color:#e8262d}
.lyrics .hit{display:inline-block;animation:pop .25s ease-out}
.controls{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px}
.play{padding:12px 20px;border:4px solid #1b1b3a;border-radius:16px;background:#3fd17f;font:inherit;font-weight:900;font-size:1.1rem;cursor:pointer;box-shadow:4px 4px 0 #1b1b3a}
.play.stop{background:#ff5fa2;color:#fff}
.play:active{transform:translate(3px,3px);box-shadow:1px 1px 0 #1b1b3a}
.thumbs{display:flex;flex-wrap:wrap;gap:6px}
.thumbs button{width:40px;height:40px;border:3px solid #1b1b3a;border-radius:10px;background:#fff;font-size:1.15rem;cursor:pointer}
.thumbs button.on{background:#ffcf3f;transform:translateY(-3px);box-shadow:0 3px 0 #1b1b3a}
button:focus-visible,.cta a:focus-visible{outline:4px solid #fff;outline-offset:2px;box-shadow:0 0 0 8px #1b1b3a}
.story{margin-top:26px;padding:18px;border:4px solid #1b1b3a;border-radius:22px;background:#fff;box-shadow:6px 6px 0 #1b1b3a;line-height:1.55}
.story h2{margin:0 0 8px;font-family:'Arial Black',sans-serif;color:#1e5bd8}
.story p{margin:0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:14px}
.cards article{padding:12px;border:3px solid #1b1b3a;border-radius:16px;background:#ffcf3f;transform:rotate(-1deg)}
.cards article:nth-child(2){background:#7fd3ff;transform:rotate(1deg)}.cards article:nth-child(3){background:#ff9dc4}
.cards b{display:block;font-family:'Arial Black',sans-serif;font-size:1.5rem}
.cta{margin-top:28px;text-align:center}
.cta a{display:inline-block;padding:18px 26px;border:5px solid #1b1b3a;border-radius:20px;background:#e8262d;color:#fff;font-family:'Arial Black',Impact,sans-serif;font-size:clamp(1.3rem,6vw,2.1rem);text-decoration:none;box-shadow:6px 6px 0 #1b1b3a;animation:wiggle 1.6s ease-in-out infinite}
.url{margin:12px 0 0;font-weight:900;font-size:1.05rem;word-break:break-all}
.fine{margin:10px auto 0;max-width:620px;font-size:.74rem;line-height:1.5}
.sun{animation:sink 3.2s ease-in forwards}
.bug{animation:buzz .5s ease-in-out infinite alternate}
.bolt{animation:blink 1s steps(2) infinite}
.sway,.bounce,.pow,.boink,.fly,.drive,.rays,.confetti,.lines{transform-box:fill-box;transform-origin:center}
.sway{animation:sway 1.2s ease-in-out infinite alternate}
.pow{animation:pop .6s ease-out}
.lines{animation:zoom .4s linear infinite}
.fly{animation:fly 3.2s ease-in-out forwards}
.rays{transform-origin:160px 90px;transform-box:view-box;animation:spin 6s linear infinite}
.bounce{animation:hop .55s ease-in-out infinite alternate}
.zzz{animation:blink 1.4s steps(2) infinite}
.boink{animation:boink 1.6s ease-in-out infinite}
.drive{animation:drive 3.2s linear forwards}
.confetti{animation:fall 1.6s linear infinite}
@keyframes sink{to{transform:translateY(40px)}}
@keyframes buzz{to{transform:translate(8px,-6px) rotate(8deg)}}
@keyframes blink{50%{opacity:0}}
@keyframes sway{to{transform:rotate(6deg) scale(1.05)}}
@keyframes pop{0%{transform:scale(.3)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes zoom{from{transform:translateX(320px)}to{transform:translateX(-200px)}}
@keyframes fly{0%{transform:translateX(-120px) rotate(-10deg)}60%{transform:translateX(130px) rotate(5deg)}100%{transform:translateX(110px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes hop{to{transform:translateY(-10px)}}
@keyframes boink{0%,100%{transform:translate(0,0)}45%{transform:translate(70px,40px) rotate(20deg)}55%{transform:translate(60px,30px) rotate(-30deg)}}
@keyframes drive{from{transform:translateX(-180px)}to{transform:translateX(150px)}}
@keyframes fall{from{transform:translateY(-20px)}to{transform:translateY(40px)}}
@keyframes wiggle{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg) scale(1.04)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
