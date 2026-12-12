<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

// Maximalist: everything, all at once, then MORE. Each press of MORE adds a
// layer of excess, up to chaos level 11, then TOO MUCH? NEVER.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()
const { tone } = useTinySynth()

const FONTS = ["Impact, 'Arial Black', sans-serif", "'Comic Sans MS', cursive", "Georgia, serif", "'Courier New', monospace", "'Times New Roman', serif", "'Brush Script MT', 'Segoe Script', cursive", "fantasy", "'Trebuchet MS', sans-serif", "Papyrus, 'Palatino Linotype', serif", "'Arial Black', sans-serif", "Verdana, sans-serif", "'Lucida Console', monospace"]
const FACTS = [
  `A NET COSTS ${facts.netCostLabel.toUpperCase()}!!!`,
  `${facts.publicDonationsToNets} OF PUBLIC DONATIONS TO AMF BUY NETS!`,
  `${facts.casesPerYear} MALARIA CASES IN ${facts.deathsYear}!`,
  `${facts.africaShare} OF MALARIA DEATHS ARE IN AFRICA!`,
  `ABOUT ${facts.peoplePerNet} PEOPLE SLEEP UNDER EACH NET!`,
  'MOSQUITOES BITE DUSK TO DAWN!',
  `${facts.fundraiserNets} NETS FUNDED BY THE AMI FUNDRAISER!`,
  'YOUNG KIDS ARE MOST AT RISK!',
  `${facts.livesSavedByTools} DEATHS PREVENTED IN ${facts.deathsYear} BY TOOLS LIKE NETS (WHO)!`,
  `${facts.deathsPerYear} MALARIA DEATHS IN ${facts.deathsYear}. ENOUGH!`,
  'RAINBOW BUTTERFLIES NEVER TOUCHES THE MONEY!',
]
const STICKER_TEXT = ['WOW', 'NETS!!', '$2!', 'YES', 'MORE', 'AMAZING', 'ZZZ (SAFELY)', 'BIG', 'HOLY MESH', 'GIVE', 'ULTRA']
const EMOJI = ['🌈', '🎆', '🦋', '💥', '✨', '🛏️', '🎉', '🔥', '💎', '🪩', '🌟']
const COLORS = ['#ff00a8', '#00e1ff', '#fff200', '#39ff14', '#ff6a00', '#9d00ff', '#ffffff']

type Sticker = { id: number; x: number; y: number; rot: number; text: string; emoji: string; font: string; color: string }
type Burst = { id: number; x: number; y: number; text: string; color: string; size: number }
type Bit = { id: number; x: number; color: string; delay: number; drift: number }

const chaos = ref(0)
const stickers = ref<Sticker[]>([])
const bursts = ref<Burst[]>([])
const confetti = ref<Bit[]>([])
let id = 0
const timers: ReturnType<typeof setTimeout>[] = []
const headFont = computed(() => FONTS[chaos.value % FONTS.length] ?? 'Impact')
const pattern = computed(() => `p${chaos.value % 6}`)
const maxed = computed(() => chaos.value >= 11)
const finale = ref<HTMLAnchorElement | null>(null)

// Each level brings a new system online, not just more stickers.
const SYSTEMS = [
  { level: 1, name: 'STICKERS' },
  { level: 2, name: 'CONFETTI' },
  { level: 3, name: 'NET TICKER' },
  { level: 5, name: 'HYPE SIREN' },
  { level: 7, name: 'DISCO FLOOR' },
  { level: 9, name: 'CROWD CHANT' },
  { level: 11, name: 'FINALE' },
] as const
const tickerDollars = computed(() => chaos.value * 10)
const newestSystem = computed(() => [...SYSTEMS].reverse().find(sys => sys.level === chaos.value)?.name ?? '')

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] as T
}

function more() {
  if (maxed.value) return
  chaos.value++
  const n = chaos.value
  stickers.value = [...stickers.value, { id: id++, x: 4 + Math.random() * 78, y: 6 + Math.random() * 84, rot: Math.random() * 60 - 30, text: pick(STICKER_TEXT), emoji: pick(EMOJI), font: FONTS[(n * 5) % FONTS.length] ?? 'Impact', color: pick(COLORS) }].slice(-11)
  bursts.value = [...bursts.value, { id: id++, x: 2 + Math.random() * 62, y: 4 + Math.random() * 80, text: FACTS[(n - 1) % FACTS.length] ?? '', color: pick(COLORS), size: 120 + Math.random() * 60 }].slice(-11)
  if (!reducedMotion.value) {
    const fresh: Bit[] = Array.from({ length: 24 }, () => ({ id: id++, x: Math.random() * 100, color: pick(COLORS), delay: Math.random() * 0.3, drift: Math.random() * 80 - 40 }))
    confetti.value = fresh
    const ids = new Set(fresh.map(b => b.id))
    timers.push(setTimeout(() => (confetti.value = confetti.value.filter(b => !ids.has(b.id))), 1700))
  }
  tone(200 + n * 70, 0.12, 'square', 0.05)
  tone(300 + n * 90, 0.12, 'sawtooth', 0.03, 0.06)
  if (n >= 5 && n < 11) [880, 660, 880].forEach((f, i) => tone(f, 0.1, 'triangle', 0.03, 0.2 + i * 0.1))
  if (n >= 11) {
    ;[523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.15, 'square', 0.05, i * 0.09))
    void nextTick(() => finale.value?.focus())
  }
}
function calmDown() {
  chaos.value = 0
  stickers.value = []
  bursts.value = []
  confetti.value = []
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <main id="main-content" class="maximalist" :class="[pattern, `lv${Math.min(chaos, 11)}`, { disco: chaos >= 7 && !reducedMotion }]">
    <div class="marquee top" aria-hidden="true"><span>★ NETS NETS NETS ★ ABSOLUTELY EVERYTHING ★ MORE IS MORE ★ BED NETS ★ {{ facts.netCostLabel.toUpperCase() }} ★ NETS NETS NETS ★ ABSOLUTELY EVERYTHING ★ MORE IS MORE ★ BED NETS ★ {{ facts.netCostLabel.toUpperCase() }} ★</span></div>

    <div class="badge b1" aria-hidden="true">100%<br />TO NETS</div>
    <div class="badge b2" aria-hidden="true">NEW!<br />ALWAYS!</div>
    <div class="badge b3" aria-hidden="true">AS SEEN<br />ON HERE</div>

    <div class="layer" aria-hidden="true">
      <div v-for="b in bursts" :key="b.id" class="burst" :style="{ left: `${b.x}%`, top: `${b.y}%`, background: b.color, width: `${b.size}px`, height: `${b.size}px` }"><span>{{ b.text }}</span></div>
      <div v-for="s in stickers" :key="s.id" class="sticker" :style="{ left: `${s.x}%`, top: `${s.y}%`, transform: `rotate(${s.rot}deg)`, fontFamily: s.font, background: s.color }">{{ s.emoji }} {{ s.text }}</div>
      <i v-for="c in confetti" :key="c.id" class="bit" :style="{ left: `${c.x}%`, background: c.color, animationDelay: `${c.delay}s`, '--drift': `${c.drift}px` }" />
    </div>

    <div class="frame">
      <div class="frame2">
        <div class="frame3">
          <p class="pre"><span>WELCOME</span> <span>TO</span> <span>THE</span> <span>MOST</span> <span>PAGE</span> <span>YOU</span> <span>HAVE</span> <span>EVER</span> <span>SEEN</span></p>
          <h1 :style="{ fontFamily: headFont }"><span class="w1">BED</span> <span class="w2">NETS</span><span class="w3">!!!</span></h1>
          <p class="sub"><b>Two dollars.</b> <i>One net.</i> <u>Every</u> <s>single</s> <em>night</em> <strong>from dusk to dawn.</strong></p>
          <p class="body">Malaria is spread by the bites of infected Anopheles mosquitoes, mostly at night. A long-lasting insecticide-treated net over a bed protects the people under it. In {{ facts.deathsYear }} there were <mark>{{ facts.casesPerYear }}</mark> cases and <mark>{{ facts.deathsPerYear }}</mark> deaths, {{ facts.africaShare }} of them in Africa. Is that too much? YES. Is this page too much? <em>NOT YET.</em></p>
          <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">💥 GIVE TO THE AMI FUNDRAISER 💥</a>
          <p class="url">{{ fundraiserLabel }}</p>
        </div>
      </div>
    </div>

    <section class="console" aria-labelledby="mx-chaos">
      <h2 id="mx-chaos">CHAOS LEVEL: <span class="lvl" aria-live="polite">{{ chaos }}</span> / 11</h2>
      <div class="dial" aria-hidden="true"><i v-for="d in 11" :key="d" :class="{ on: d <= chaos }" /></div>
      <button type="button" class="more" :disabled="maxed" @click="more">{{ maxed ? 'MAXIMUM' : 'MORE' }}</button>
      <ul class="systems" aria-label="Systems online">
        <li v-for="sys in SYSTEMS" :key="sys.name" :class="{ online: chaos >= sys.level }">
          <span aria-hidden="true">{{ chaos >= sys.level ? '●' : '○' }}</span> {{ sys.name }}<span class="visually-hidden">{{ chaos >= sys.level ? ' online' : ` unlocks at level ${sys.level}` }}</span>
        </li>
      </ul>
      <p class="new-system" aria-live="polite">{{ newestSystem ? `NEW SYSTEM ONLINE: ${newestSystem}!!!` : '' }}</p>
      <p v-if="chaos >= 3" class="ticker">NET TICKER: US${{ tickerDollars }} = <b>{{ netsFor(tickerDollars) }} NETS</b> = ABOUT <b>{{ peopleFor(tickerDollars) }} PEOPLE</b> SLEEPING SAFER!!!</p>
      <p v-if="chaos >= 9" class="chant" aria-hidden="true">NETS! NETS! NETS! NETS! NETS! NETS!</p>
    </section>

    <p class="fine">Every cent goes to the <b>Against Malaria Foundation</b> (ALL CAPS: AGAINST MALARIA FOUNDATION). Rainbow Butterflies never handles the money. AMI, the fundraiser's namesake, is an AI. Sources: {{ facts.whoSource }}; Against Malaria Foundation, {{ facts.asOf }}.</p>

    <div class="marquee bottom" aria-hidden="true"><span>✦ DUSK ✦ TO ✦ DAWN ✦ {{ facts.publicDonationsToNets }} TO NETS ✦ MAXIMUM NET ✦ DUSK ✦ TO ✦ DAWN ✦ {{ facts.publicDonationsToNets }} TO NETS ✦ MAXIMUM NET ✦</span></div>

    <section v-if="maxed" class="never" role="dialog" aria-modal="false" aria-labelledby="mx-never">
      <h2 id="mx-never">TOO MUCH?<br /><span>NEVER.</span></h2>
      <a ref="finale" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">DONATE!!!!!!!!!!!</a>
      <p class="url">{{ fundraiserLabel }}</p>
      <button type="button" @click="calmDown">fine, less (start over)</button>
    </section>
  </main>
</template>

<style scoped>
.maximalist{position:relative;min-height:100dvh;overflow:hidden;padding:56px clamp(12px,4vw,40px) 150px;color:#fff;font-family:Verdana,system-ui,sans-serif;background-color:#ff00a8;transition:background .3s}
.p0{background-image:repeating-linear-gradient(45deg,#ff00a8 0 20px,#ff6a00 20px 40px,#fff200 40px 60px,#00e1ff 60px 80px)}
.p1{background-image:radial-gradient(#fff200 22%,transparent 23%),radial-gradient(#00e1ff 22%,transparent 23%),linear-gradient(135deg,#9d00ff,#ff00a8);background-size:40px 40px,40px 40px,100% 100%;background-position:0 0,20px 20px,0 0}
.p2{background-image:conic-gradient(from 0deg,#ff00a8,#fff200,#39ff14,#00e1ff,#9d00ff,#ff00a8)}
.p3{background-image:repeating-radial-gradient(circle at 30% 40%,#39ff14 0 14px,#9d00ff 14px 28px,#ff6a00 28px 42px)}
.p4{background-image:linear-gradient(90deg,#ff00a8 50%,transparent 50%),linear-gradient(#00e1ff 50%,#fff200 50%);background-size:30px 30px,30px 30px}
.p5{background-image:repeating-conic-gradient(#000 0 25%,#fff 0 50%);background-size:34px 34px}
.marquee{position:absolute;left:0;right:0;z-index:3;overflow:hidden;white-space:nowrap;background:#000;color:#fff200;font-family:Impact,sans-serif;font-size:1.2rem;letter-spacing:.1em;border-block:4px double #00e1ff}
.marquee.top{top:0}.marquee.bottom{bottom:96px;color:#39ff14;background:#9d00ff}
.marquee span{display:inline-block;padding:6px 0;animation:scroll 14s linear infinite}
.marquee.bottom span{animation-direction:reverse;animation-duration:18s}
.badge{position:absolute;z-index:4;pointer-events:none;display:grid;place-items:center;width:84px;height:84px;font-family:'Arial Black',sans-serif;font-size:.7rem;line-height:1.1;text-align:center;color:#000;clip-path:polygon(50% 0,61% 15%,79% 9%,79% 27%,97% 32%,87% 48%,97% 65%,79% 71%,79% 90%,61% 84%,50% 100%,39% 84%,21% 90%,21% 71%,3% 65%,13% 48%,3% 32%,21% 27%,21% 9%,39% 15%);animation:spin 6s linear infinite}
.b1{top:52px;right:6px;background:#fff200}.b2{top:40%;left:-14px;background:#39ff14;animation-direction:reverse}.b3{bottom:150px;right:10px;background:#00e1ff;animation-duration:9s}
.layer{position:absolute;inset:0;z-index:2;pointer-events:none}
.burst{position:absolute;display:grid;place-items:center;padding:22px;color:#000;font-family:Impact,sans-serif;font-size:.68rem;line-height:1.1;text-align:center;clip-path:polygon(50% 0,58% 20%,78% 6%,74% 28%,98% 26%,82% 44%,100% 58%,78% 64%,88% 88%,64% 78%,50% 100%,38% 78%,12% 88%,22% 64%,0 58%,18% 44%,2% 26%,26% 28%,22% 6%,42% 20%);animation:spin 10s linear infinite,pop .4s ease-out}
.burst span{max-width:80%;animation:spin 10s linear infinite reverse}
.sticker{position:absolute;padding:6px 10px;border:4px dotted #000;border-radius:12px;color:#000;font-weight:900;font-size:clamp(.8rem,3vw,1.2rem);box-shadow:6px 6px 0 #000,10px 10px 0 #fff;white-space:nowrap;animation:pop .35s ease-out}
.bit{position:absolute;top:-10px;width:10px;height:14px;animation:fall 1.4s ease-in forwards}
.frame,.console,.fine{position:relative;z-index:3;max-width:820px;margin-left:auto;margin-right:auto}
.frame{margin-top:28px;padding:8px;background:repeating-linear-gradient(90deg,#fff200 0 12px,#000 12px 24px);border:6px ridge #ff6a00;outline:6px dashed #00e1ff;outline-offset:4px;transform:rotate(-1.2deg)}
.frame2{padding:8px;border:8px double #ff00a8;background:#39ff14}
.frame3{padding:clamp(14px,4vw,28px);border:5px groove #9d00ff;background:linear-gradient(135deg,#000 0%,#2b0040 50%,#000 100%);text-align:center}
.pre{margin:0;font-size:.8rem;line-height:1.6}
.pre span{display:inline-block;padding:0 4px}
.pre span:nth-child(odd){font-family:Georgia,serif;font-style:italic;color:#fff200}.pre span:nth-child(3n){font-family:'Courier New',monospace;color:#00e1ff;background:#ff00a8}.pre span:nth-child(4n){font-family:'Comic Sans MS',cursive;color:#39ff14}
h1{margin:8px 0;font-size:clamp(3rem,16vw,7rem);line-height:.9;letter-spacing:-.02em}
h1 span{display:inline-block}
.w1{color:#fff200;text-shadow:4px 4px 0 #ff00a8,8px 8px 0 #00e1ff,12px 12px 0 #000;transform:rotate(-4deg)}
.w2{color:#00e1ff;text-shadow:-4px 4px 0 #ff6a00,-8px 8px 0 #fff;transform:rotate(3deg);animation:throb 1s ease-in-out infinite}
.w3{color:#ff00a8;transform:skew(-15deg)}
.sub{font-size:clamp(1rem,4vw,1.4rem);font-family:'Times New Roman',serif}
.sub b{font-family:Impact,sans-serif;color:#ff6a00}.sub i{font-family:'Brush Script MT',cursive;font-size:1.3em;color:#00e1ff}.sub u{text-decoration:wavy underline #39ff14}.sub s{color:#ff00a8}.sub em{font-family:'Courier New',monospace;background:#fff200;color:#000}.sub strong{font-family:fantasy;letter-spacing:.06em}
.body{font-family:'Trebuchet MS',sans-serif;line-height:1.6;font-size:.95rem}
mark{background:#ff00a8;color:#fff;padding:0 4px;border:2px solid #fff200}
.give{display:inline-block;margin-top:8px;padding:16px 22px;border:5px outset #fff200;background:linear-gradient(90deg,#ff00a8,#ff6a00,#fff200,#39ff14,#00e1ff,#9d00ff);background-size:300% 100%;color:#000;font-family:'Arial Black',sans-serif;font-size:clamp(1rem,4.6vw,1.5rem);text-decoration:none;box-shadow:0 0 0 5px #000,0 0 0 10px #fff,0 0 30px 12px #ff00a8;animation:slide 2s linear infinite}
.url{margin:14px 0 0;font-family:'Courier New',monospace;font-weight:900;color:#fff200;word-break:break-all;text-shadow:2px 2px 0 #000}
.console{margin-top:34px;padding:18px;border:6px solid #000;background:#fff200;color:#000;text-align:center;box-shadow:10px 10px 0 #9d00ff,20px 20px 0 #00e1ff}
.console h2{margin:0;font-family:Impact,sans-serif;font-size:clamp(1.4rem,6vw,2.2rem);letter-spacing:.04em}
.lvl{display:inline-block;min-width:1.6em;color:#ff00a8;font-size:1.4em}
.dial{display:flex;justify-content:center;gap:4px;margin:10px 0}
.dial i{width:min(22px,6vw);height:26px;border:2px solid #000;background:#fff}
.dial i.on{background:#ff00a8;box-shadow:0 0 8px #ff00a8}
.more{padding:16px 40px;border:6px outset #ff00a8;border-radius:999px;background:radial-gradient(circle at 30% 30%,#fff,#ff00a8 60%);color:#fff;font-family:Impact,sans-serif;font-size:clamp(2rem,9vw,3.4rem);letter-spacing:.12em;text-shadow:3px 3px 0 #000;cursor:pointer;animation:throb .8s ease-in-out infinite}
.more:disabled{cursor:default;filter:saturate(2)}
.more:focus-visible,.give:focus-visible,.never a:focus-visible,.never button:focus-visible{outline:6px dashed #000;outline-offset:6px}
.fine{margin-top:26px;padding:10px;background:#000;color:#fff;font-size:.72rem;line-height:1.5;font-family:'Lucida Console',monospace}
.never{position:fixed;inset:0;z-index:20;display:grid;place-content:center;justify-items:center;gap:10px;padding:20px 16px 120px;text-align:center;background:repeating-conic-gradient(from 0deg at 50% 50%,#ff00a8 0 15deg,#fff200 15deg 30deg,#00e1ff 30deg 45deg);overflow-y:auto}
.never h2{margin:0;font-family:Impact,sans-serif;font-size:clamp(2.6rem,14vw,7rem);line-height:.9;color:#000;-webkit-text-stroke:2px #fff;animation:throb .6s ease-in-out infinite}
.never h2 span{color:#ff00a8}
.never a{display:block;max-width:92vw;padding:clamp(16px,5vw,30px);border:8px double #000;background:#39ff14;color:#000;font-family:'Arial Black',sans-serif;font-size:clamp(1.6rem,9vw,4.5rem);text-decoration:none;word-break:break-all;box-shadow:0 0 0 10px #fff,0 0 60px 20px #9d00ff}
.never .url{color:#000;background:#fff;padding:4px 8px;text-shadow:none}
.never button{padding:8px 14px;border:3px solid #000;background:#fff;font-family:'Comic Sans MS',cursive;cursor:pointer}
.lv3 .frame3{border-style:dotted}.lv5 .frame{transform:rotate(1.5deg)}.lv7 .frame{transform:rotate(-2.5deg) scale(1.02)}.lv9 .frame{transform:rotate(2deg) skew(-2deg)}.lv10 .console{transform:rotate(-1deg)}
@keyframes scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pop{from{scale:0}to{scale:1}}
@keyframes throb{50%{scale:1.08}}
@keyframes slide{to{background-position:300% 0}}
@keyframes fall{to{transform:translate(var(--drift),110vh) rotate(720deg)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
.systems{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:12px 0 0;padding:0;list-style:none}
.systems li{padding:4px 10px;border:2px dashed currentColor;font:900 .72rem 'Courier New',monospace;opacity:.5}
.systems li.online{opacity:1;border-style:solid;background:#fff200;color:#120020}
.new-system{min-height:1.3em;margin:8px 0 0;font:900 .9rem Impact,'Arial Black',sans-serif;letter-spacing:.06em}
.ticker{margin:8px auto 0;max-width:560px;padding:8px 10px;background:#120020;color:#39ff14;font:700 .85rem 'Courier New',monospace}
.chant{margin:8px 0 0;font:900 clamp(1rem,4vw,1.6rem) Impact,'Arial Black',sans-serif;color:#ff00a8;animation:chant .5s steps(2) infinite}
.disco .frame,.disco .layer{animation:disco 2.4s linear infinite}
.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes disco{to{filter:hue-rotate(360deg)}}
@keyframes chant{50%{transform:scale(1.06)}}
@media(prefers-reduced-motion:reduce){.chant,.disco .frame,.disco .layer{animation:none}}
</style>
