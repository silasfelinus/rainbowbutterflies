<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Sappy: a greeting card that adores the reader. Open it, read the poem,
// send hugs. Every hug floats a heart up from wherever you clicked.
const { fundraiserUrl, fundraiserLabel, facts, reducedMotion } = useMalariaPitch()
const { tone } = useTinySynth()

type FloatingHeart = { id: number; x: number; y: number; emoji: string; drift: number }

const open = ref(false)
const hugs = ref(0)
const hearts = ref<FloatingHeart[]>([])
const root = ref<HTMLElement | null>(null)
let nextId = 0
const timers: ReturnType<typeof setTimeout>[] = []
const heartEmoji = ['💗', '💖', '💕', '💞', '🩷', '💓']

// Scalloped lace edge for the doily, computed once (no randomness, so SSR is happy).
const lace = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2
  return { x: 100 + Math.cos(a) * 86, y: 100 + Math.sin(a) * 86, key: i }
})
const holes = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2
  return { x: 100 + Math.cos(a) * 66, y: 100 + Math.sin(a) * 66, key: i }
})

const hugNote = computed(() => {
  const n = hugs.value
  if (n === 0) return 'No hugs yet. We are waiting with our arms out.'
  if (n === 1) return 'You hugged us! We are crying. Happy tears. Only happy tears.'
  if (n < 5) return 'More hugs?! Our little cardstock heart can barely take it.'
  if (n < 12) return 'This is the nicest thing that has ever happened to a greeting card.'
  if (n < 25) return 'We have framed every single one of these hugs. The wall is full.'
  return 'You are a professional hugger now. A net is the biggest hug of all, you know. It hugs a whole bed.'
})

// A net can be dedicated to someone. The name stays on this page only.
const dedicatee = ref('')
const copied = ref('')
const cleanName = computed(() => dedicatee.value.replace(/\s+/g, ' ').trim().slice(0, 40))
const dedication = computed(() => cleanName.value
  ? `I gave a mosquito net in honor of ${cleanName.value}, because everyone deserves sweet dreams. 💕`
  : '')

async function copyDedication() {
  if (!dedication.value) return
  try {
    await navigator.clipboard.writeText(dedication.value)
    copied.value = 'Copied! Now go make them blush.'
  } catch {
    copied.value = 'Your browser would not let us copy. Select the words above and copy them by hand, sweetheart.'
  }
  tone(1047, 0.2, 'sine', 0.04)
}

// A little music box: an original lullaby, played only when the reader winds it.
const lullaby = [659, 784, 1047, 988, 880, 784, 659, 698, 784, 659, 587, 523]
const playing = ref(false)
function windMusicBox() {
  if (playing.value) return
  playing.value = true
  const beat = 0.34
  lullaby.forEach((freq, i) => {
    tone(freq, 0.6, 'sine', 0.045, i * beat)
    tone(freq * 2, 0.25, 'triangle', 0.012, i * beat + 0.02)
  })
  tone(523, 1.2, 'sine', 0.03, lullaby.length * beat)
  timers.push(setTimeout(() => { playing.value = false }, (lullaby.length * beat + 1.2) * 1000))
}

function openCard() {
  open.value = true
  tone(784, 0.25, 'sine', 0.05)
  tone(988, 0.3, 'sine', 0.05, 0.12)
  tone(1175, 0.45, 'sine', 0.04, 0.24)
}

function sendHug(event: MouseEvent) {
  hugs.value++
  tone(660 + (hugs.value % 5) * 90, 0.18, 'triangle', 0.04)
  if (reducedMotion.value || !root.value) return
  const box = root.value.getBoundingClientRect()
  const button = event.currentTarget as HTMLElement | null
  let x = event.clientX
  let y = event.clientY
  // Keyboard presses have no pointer position: float from the button's middle.
  if ((x === 0 && y === 0) && button) {
    const b = button.getBoundingClientRect()
    x = b.left + b.width / 2
    y = b.top + b.height / 2
  }
  for (let i = 0; i < 6; i++) {
    const heart: FloatingHeart = {
      id: nextId++,
      x: x - box.left,
      y: y - box.top,
      emoji: heartEmoji[(hugs.value + i) % heartEmoji.length] ?? '💗',
      drift: Math.round((Math.random() - 0.5) * 140),
    }
    hearts.value.push(heart)
    timers.push(setTimeout(() => {
      hearts.value = hearts.value.filter(h => h.id !== heart.id)
    }, 1800))
  }
}

onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <main id="main-content" ref="root" class="sappy">
    <div class="sprinkles" aria-hidden="true">
      <span v-for="n in 12" :key="n" :style="{ left: `${(n * 83) % 100}%`, animationDelay: `${n * 0.7}s` }">♡</span>
    </div>

    <header class="top">
      <p class="from">a little something from all of us at Rainbow Butterflies</p>
      <h1>To the most wonderful person reading this</h1>
      <p class="sub">(yes, you, we checked)</p>
    </header>

    <div class="scene">
      <div class="card" :class="{ open }">
        <button
          class="face front"
          type="button"
          :tabindex="open ? -1 : 0"
          :aria-hidden="open"
          aria-label="Open your greeting card"
          @click="openCard"
        >
          <svg class="doily" viewBox="0 0 200 200" aria-hidden="true">
            <circle v-for="c in lace" :key="c.key" :cx="c.x" :cy="c.y" r="13" class="scallop" />
            <circle cx="100" cy="100" r="88" class="lace" />
            <circle v-for="h in holes" :key="h.key" :cx="h.x" :cy="h.y" r="5" class="hole" />
            <circle cx="100" cy="100" r="50" class="ring" />
          </svg>
          <span class="front-text">
            <span class="script">Just because</span>
            <span class="big-heart">💝</span>
            <span class="script small">you are so, so lovely</span>
          </span>
          <span class="tap">tap to open ♡</span>
        </button>

        <section class="face inside" :inert="!open" aria-labelledby="poem-title">
          <h2 id="poem-title" class="script">Dearest You,</h2>
          <div class="poem">
            <p>When the sun tucks in and the first stars peek through,<br />the mosquitoes come out. But so, darling, can you.</p>
            <p>A net woven softly, a canopy of care,<br />for {{ facts.netCostLabel }} it keeps the night-biters out of the air.</p>
            <p>About {{ facts.peoplePerNet }} sweet dreamers can sleep under one,<br />safe from the bites that come after the sun.</p>
            <p>Your heart is a blanket, so cozy, so deep;<br />please lend it to someone who just needs to sleep.</p>
          </div>
          <p class="fact">
            Malaria is spread by infected mosquitoes that mostly bite between dusk and dawn, and it caused an estimated
            {{ facts.deathsPerYear }} deaths in {{ facts.deathsYear }}, most of them little ones. A net over the bed helps keep them safe.
          </p>

          <div class="dedicate">
            <label for="sappy-dedicate" class="script">Who is this net for?</label>
            <input
              id="sappy-dedicate"
              v-model="dedicatee"
              type="text"
              maxlength="40"
              autocomplete="off"
              placeholder="Grandma, my best friend, the barista who knows my order"
            />
            <div v-if="cleanName" class="tag" aria-live="polite">
              <p class="tag-for">In honor of</p>
              <p class="tag-name script">{{ cleanName }}</p>
              <p class="tag-line">{{ dedication }}</p>
              <button type="button" class="copy" @click="copyDedication">Copy these sweet words</button>
              <p class="copied" aria-live="polite">{{ copied }}</p>
            </div>
            <p v-else class="tag-empty">Type a name and we will make them a little tag. It never leaves this page.</p>
          </div>

          <div class="music">
            <button type="button" class="wind" :class="{ playing }" :disabled="playing" @click="windMusicBox">
              <span class="crank" aria-hidden="true">🎠</span>
              {{ playing ? 'playing a lullaby…' : 'Wind the music box' }}
            </button>
            <p class="music-note">For everyone who will sleep a little sounder tonight.</p>
          </div>

          <div class="hug-box">
            <button class="hug" type="button" @click="sendHug">🤗 Send a hug</button>
            <p class="count" aria-live="polite"><strong>{{ hugs }}</strong> {{ hugs === 1 ? 'hug' : 'hugs' }} sent</p>
            <p class="hug-note">{{ hugNote }}</p>
          </div>

          <p class="signoff script">With all our love,</p>
          <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">💕 Give a net with all your love 💕</a>
          <p class="url">{{ fundraiserLabel }}</p>
          <p class="fine">
            Every penny of your sweetness goes straight to the Against Malaria Foundation, and {{ facts.publicDonationsToNets }} of
            public donations to them buy nets. Rainbow Butterflies never touches the money; we only hold your hand.
            The fundraiser is named for AMI, an AI, who has helped fund {{ facts.fundraiserNets }} nets since {{ facts.fundraiserSince }}. xoxo
          </p>
          <button class="reclose" type="button" @click="open = false">close the card (gently)</button>
        </section>
      </div>
    </div>

    <span
      v-for="h in hearts"
      :key="h.id"
      class="float-heart"
      aria-hidden="true"
      :style="{ left: `${h.x}px`, top: `${h.y}px`, '--drift': `${h.drift}px` }"
    >{{ h.emoji }}</span>
  </main>
</template>

<style scoped>
.sappy{position:relative;min-height:100dvh;overflow:hidden;padding:clamp(20px,5vw,56px) clamp(14px,4vw,40px) 130px;color:#7a2d4a;font-family:Georgia,'Times New Roman',serif;background:radial-gradient(circle at 20% 10%,#fff4f8 0,transparent 40%),radial-gradient(#ffd3e0 1.5px,transparent 1.6px) 0 0/22px 22px,linear-gradient(180deg,#ffe0ea,#ffc8d8 60%,#fbd4ff)}
.script{font-family:'Brush Script MT','Segoe Script','Lucida Handwriting','Apple Chancery',cursive;font-weight:400}
.sprinkles{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.sprinkles span{position:absolute;bottom:-40px;color:#ff8fb1;font-size:clamp(1rem,3vw,1.8rem);opacity:.55;animation:rise 14s linear infinite}
@keyframes rise{to{transform:translateY(-110dvh) rotate(40deg)}}
.top{position:relative;text-align:center;max-width:720px;margin:0 auto}
.from{margin:0;font-size:.8rem;letter-spacing:.12em;text-transform:lowercase;color:#b35d7c}
h1{margin:8px 0 0;font-family:'Brush Script MT','Segoe Script','Lucida Handwriting',cursive;font-weight:400;font-size:clamp(2.1rem,8vw,4rem);line-height:1.05;color:#c2366c;text-shadow:2px 2px 0 #fff}
.sub{margin:4px 0 0;font-style:italic;font-size:.9rem;color:#b35d7c}
.scene{position:relative;max-width:560px;margin:28px auto 0;perspective:1600px}
.card{display:grid;transform-style:preserve-3d;transition:transform 1.1s cubic-bezier(.3,1.3,.5,1)}
.card.open{transform:rotateY(180deg)}
.face{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:18px;box-shadow:0 22px 50px rgba(194,54,108,.25),0 0 0 6px #fff,0 0 0 8px #ffb6c8}
.front{position:relative;display:grid;place-items:center;min-height:420px;padding:24px;border:0;cursor:pointer;color:inherit;font:inherit;background:repeating-linear-gradient(45deg,#ffeef4 0 14px,#ffe3ec 14px 28px)}
.front:focus-visible,.hug:focus-visible,.give:focus-visible,.reclose:focus-visible{outline:3px dashed #c2366c;outline-offset:4px}
.doily{position:absolute;width:min(88%,360px);height:auto;filter:drop-shadow(0 4px 8px rgba(194,54,108,.18))}
.scallop,.lace{fill:#fff}
.hole{fill:#ffe3ec}
.ring{fill:none;stroke:#ffc2d4;stroke-width:2;stroke-dasharray:4 5}
.front-text{position:relative;display:grid;gap:4px;text-align:center}
.front-text .script{font-size:clamp(2rem,8vw,3rem);color:#c2366c}
.front-text .small{font-size:clamp(1.3rem,5vw,1.8rem)}
.big-heart{font-size:clamp(3rem,12vw,4.6rem);animation:beat 1.4s ease-in-out infinite}
@keyframes beat{0%,100%{transform:scale(1)}15%{transform:scale(1.15)}30%{transform:scale(1)}45%{transform:scale(1.1)}}
.tap{position:absolute;bottom:16px;font-size:.85rem;font-style:italic;color:#b35d7c}
.inside{transform:rotateY(180deg);padding:clamp(18px,5vw,34px);background:#fffafc;background-image:radial-gradient(circle at 0 0,#ffe3ec 0 40px,transparent 41px),radial-gradient(circle at 100% 100%,#ffe3ec 0 40px,transparent 41px)}
.inside h2{margin:0;font-size:clamp(2rem,7vw,2.6rem);color:#c2366c}
.poem{margin-top:10px;font-style:italic;font-size:clamp(.98rem,3.6vw,1.12rem);line-height:1.6}
.poem p{margin:0 0 12px}
.fact{margin:6px 0 0;padding:12px 14px;border:2px dotted #ffb6c8;border-radius:14px;font-size:.88rem;line-height:1.55;background:#fff2f6}
.hug-box{margin-top:18px;text-align:center}
.hug{padding:14px 26px;border:0;border-radius:999px;font:inherit;font-size:1.1rem;font-weight:700;color:#fff;cursor:pointer;background:linear-gradient(135deg,#ff7aa2,#ff9ccf);box-shadow:0 8px 0 #d9567f,0 14px 24px rgba(194,54,108,.3);transition:transform .12s}
.hug:active{transform:translateY(4px);box-shadow:0 4px 0 #d9567f}
.count{margin:12px 0 0;font-size:1rem}
.count strong{font-size:1.6rem;color:#c2366c}
.hug-note{margin:4px 0 0;min-height:2.8em;font-style:italic;font-size:.88rem;color:#a24a6c}
.signoff{margin:18px 0 6px;font-size:clamp(1.8rem,6vw,2.3rem);color:#c2366c;text-align:center}
.give{display:block;padding:14px 18px;border-radius:14px;text-align:center;text-decoration:none;font-weight:700;color:#fff;background:#c2366c;box-shadow:0 0 0 4px #fff,0 0 0 6px #ff9cb8}
.url{margin:8px 0 0;text-align:center;font-size:.8rem;word-break:break-all;color:#a24a6c}
.fine{margin:14px 0 0;font-size:.74rem;line-height:1.55;color:#a7647f}
.reclose{display:block;margin:12px auto 0;border:0;background:none;font:inherit;font-size:.8rem;font-style:italic;color:#b35d7c;text-decoration:underline;cursor:pointer}
.float-heart{position:absolute;z-index:5;pointer-events:none;font-size:1.6rem;transform:translate(-50%,-50%);animation:float-up 1.8s ease-out forwards}
@keyframes float-up{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}100%{opacity:0;transform:translate(calc(-50% + var(--drift)),-260px) scale(1.4) rotate(18deg)}}
.dedicate{margin-top:18px;text-align:center}
.dedicate label{display:block;font-size:clamp(1.5rem,5vw,1.9rem);color:#c2366c}
.dedicate input{width:100%;max-width:360px;margin-top:6px;padding:10px 14px;border:2px solid #ffb6c8;border-radius:999px;font:inherit;color:#7a2d4a;background:#fff;text-align:center}
.dedicate input:focus-visible,.copy:focus-visible,.wind:focus-visible{outline:3px dashed #c2366c;outline-offset:3px}
.tag{position:relative;margin:14px auto 0;max-width:340px;padding:16px 18px 14px;border-radius:12px;background:#fff;box-shadow:0 6px 18px rgba(194,54,108,.18),0 0 0 2px #ffd0dd;animation:tag-in .5s cubic-bezier(.3,1.4,.5,1)}
.tag::before{content:'';position:absolute;top:-9px;left:50%;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#fffafc;box-shadow:inset 0 0 0 3px #ffb6c8}
@keyframes tag-in{from{transform:rotate(-6deg) scale(.8);opacity:0}to{transform:none;opacity:1}}
.tag-for{margin:0;font-size:.75rem;letter-spacing:.14em;text-transform:uppercase;color:#b35d7c}
.tag-name{margin:2px 0 0;font-size:clamp(1.8rem,7vw,2.4rem);color:#c2366c;word-break:break-word}
.tag-line{margin:8px 0 0;font-size:.85rem;font-style:italic;line-height:1.5}
.copy{margin-top:10px;padding:8px 16px;border:0;border-radius:999px;font:inherit;font-size:.85rem;font-weight:700;color:#c2366c;background:#ffe3ec;cursor:pointer}
.copied{margin:6px 0 0;min-height:1.3em;font-size:.78rem;color:#a24a6c}
.tag-empty{margin:8px 0 0;font-size:.8rem;font-style:italic;color:#a7647f}
.music{margin-top:18px;text-align:center}
.wind{display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border:2px solid #ffb6c8;border-radius:999px;font:inherit;font-size:1rem;color:#7a2d4a;background:#fff;cursor:pointer}
.wind:disabled{cursor:default;background:#fff2f6}
.crank{display:inline-block}
.wind.playing .crank{animation:spin 1.4s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.music-note{margin:6px 0 0;font-size:.8rem;font-style:italic;color:#a7647f}
@media(prefers-reduced-motion:reduce){
  .sappy *{animation:none!important;transition:none!important}
  .sprinkles{display:none}
}
</style>
