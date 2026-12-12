<script setup lang="ts">
import { computed, ref, watch } from 'vue'

// Sarcastic: a deadpan office memo from someone who could not care less,
// except they absolutely do. Flip on the subtitles to read what they mean.
const { fundraiserUrl, fundraiserLabel, facts, netsFor } = useMalariaPitch()
const { tone } = useTinySynth()

type Line = { snark: string; sincere: string }
type Remark = { snark: string; honest: string }

const subtitles = ref(false)
const rolls = ref(0)
const remarkIndex = ref(-1)

const lines = computed<Line[]>(() => [
  {
    snark: 'Oh great. Another charity page. You must be thrilled.',
    sincere: 'Thank you for being here. Genuinely. This one matters.',
  },
  {
    snark: 'Malaria? Sure. Probably a tiny thing nobody needs to worry about.',
    sincere: `In ${facts.deathsYear} malaria caused an estimated ${facts.casesPerYear} cases and ${facts.deathsPerYear} deaths, most of them young children.`,
  },
  {
    snark: 'And the plan is to fight it with... fabric. Bold. Visionary.',
    sincere: 'The mosquitoes that spread malaria mostly bite between dusk and dawn, so an insecticide-treated net over a sleeping person is one of the best-tested protections there is.',
  },
  {
    snark: `It costs ${facts.netCostLabel}. I will need to speak to my financial advisor.`,
    sincere: `About US$${facts.netCostUsd} buys one long-lasting net, and each net covers about ${facts.peoplePerNet} people.`,
  },
  {
    snark: 'I am sure the money disappears somewhere extremely mysterious.',
    sincere: `It goes straight to the Against Malaria Foundation, and ${facts.publicDonationsToNets} of public donations to them buy nets. Rainbow Butterflies never handles it.`,
  },
  {
    snark: 'Also an AI named AMI started a fundraiser. Naturally. Why not.',
    sincere: `AMI really is an AI, and its fundraiser has funded ${facts.fundraiserNets} nets (${facts.fundraiserRaised} since ${facts.fundraiserSince}).`,
  },
])

const remarks: Remark[] = [
  { snark: 'Wow. Two dollars. Truly a fortune.', honest: `It is also, honestly, ${netsFor(2)} whole net.` },
  { snark: 'Oh no. Clicking a link. The exhaustion.', honest: 'It opens the Against Malaria Foundation fundraiser page. That is the entire ordeal.' },
  { snark: 'Mosquitoes only bite at night? How convenient for them.', honest: 'That is exactly why a net over the bed works so well.' },
  { snark: 'Yes, please, tell me more numbers. I love numbers.', honest: `${facts.africaShare} of malaria deaths are in Africa (${facts.whoSource}).` },
  { snark: 'Twenty dollars? Look at the philanthropist over here.', honest: `Twenty dollars is ${netsFor(20)} nets. That is a real, specific amount of protection.` },
  { snark: 'Somebody alert the press. A person cared about something.', honest: 'You did. That is the whole thing. That is all this page wanted.' },
  { snark: 'I rolled my eyes so hard I can see my own opinions.', honest: `WHO says tools like nets prevented around ${facts.livesSavedByTools} deaths in ${facts.deathsYear}. They work.` },
]

const remark = computed(() => (remarkIndex.value >= 0 ? remarks[remarkIndex.value % remarks.length] : undefined))
const strain = computed(() => {
  if (rolls.value === 0) return 'none (suspicious)'
  if (rolls.value < 3) return 'mild'
  if (rolls.value < 6) return 'moderate'
  if (rolls.value < 10) return 'severe'
  return 'please see an optometrist'
})

// The enthusiasm meter: it starts at contractually obligated, and every
// honest moment the reader draws out pushes it up until the memo cracks.
const enthusiasm = ref(3)
const probes = ref(0)
const probeReplies = [
  'Care? About nets? Please. (Checks the net count again.)',
  'I am not tearing up. It is allergies. Mosquito allergies.',
  'Fine, I looked up how nets work. For research. Not because I care.',
  'I may have told my family about it at dinner. Twice.',
  'Okay. I care. I have always cared. Do not make it weird.',
] as const
const probeReply = computed(() => (probes.value ? probeReplies[Math.min(probes.value, probeReplies.length) - 1] : ''))
const cracked = computed(() => enthusiasm.value >= 100)
const meterLabel = computed(() => {
  const e = enthusiasm.value
  if (e >= 100) return 'unprofessionally high'
  if (e >= 70) return 'visibly trying not to smile'
  if (e >= 40) return 'grudgingly warm'
  if (e >= 15) return 'faint flicker'
  return 'contractually obligated'
})

function boost(amount: number) {
  const before = enthusiasm.value
  enthusiasm.value = Math.min(100, enthusiasm.value + amount)
  if (before < 100 && enthusiasm.value >= 100) {
    ;[392, 494, 587, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, i * 0.12))
  }
}

function probe() {
  probes.value++
  boost(18)
  tone(440 + probes.value * 40, 0.1, 'sine', 0.04)
}

watch(subtitles, (on) => {
  if (on) boost(20)
})

function rollEyes() {
  rolls.value++
  remarkIndex.value++
  boost(7)
  // A sigh, as a sound. Descending, unimpressed.
  tone(330, 0.35, 'sine', 0.05)
  tone(220, 0.5, 'sine', 0.04, 0.25)
}
</script>

<template>
  <main id="main-content" class="sarcastic">
    <div class="memo">
      <header class="memo-head">
        <p><span>TO:</span> You, apparently</p>
        <p><span>FROM:</span> The Department of Whatever</p>
        <p><span>RE:</span> Malaria (sigh)</p>
        <p><span>PRIORITY:</span> <s>Low</s> Fine. High.</p>
      </header>

      <div class="toggle-row">
        <button
          class="switch"
          type="button"
          role="switch"
          :aria-checked="subtitles"
          @click="subtitles = !subtitles"
        >
          <span class="knob" aria-hidden="true" />
          Sarcasm subtitles: <strong>{{ subtitles ? 'ON' : 'OFF' }}</strong>
        </button>
        <span class="hint">{{ subtitles ? 'Ugh. Now you can see our feelings.' : 'For people who need things spelled out. No judgment. Some judgment.' }}</span>
      </div>

      <ol class="lines">
        <li v-for="(line, i) in lines" :key="i" :class="{ first: i === 0 }">
          <component :is="i === 0 ? 'h1' : 'p'" class="snark">{{ line.snark }}</component>
          <p class="sincere" :class="{ show: subtitles }" :aria-hidden="!subtitles">
            <span class="tag">[sincerely]</span> {{ line.sincere }}
          </p>
        </li>
      </ol>
    </div>

    <section class="eye-zone" aria-labelledby="eye-title">
      <h2 id="eye-title">The Eye-Roll Station™</h2>
      <p class="eye-sub">Mandatory for all staff. Press as needed.</p>
      <button class="eye-btn" type="button" aria-label="Roll eyes and hear a sarcastic remark" @click="rollEyes">
        <svg viewBox="0 0 120 120" class="eye" aria-hidden="true">
          <circle cx="60" cy="60" r="54" class="white" />
          <g :key="rolls" class="pupil-track" :class="{ rolling: rolls > 0 }">
            <circle cx="60" cy="30" r="20" class="pupil" />
            <circle cx="66" cy="24" r="5" class="glint" />
          </g>
          <path d="M8 46 Q60 10 112 46" class="lid" />
        </svg>
        <span>Roll eyes</span>
      </button>
      <div class="remark" aria-live="polite">
        <template v-if="remark">
          <p class="r-snark">“{{ remark.snark }}”</p>
          <p class="r-honest">Honestly though: {{ remark.honest }}</p>
        </template>
        <p v-else class="r-snark">“Go on. We know you want to.”</p>
      </div>
      <p class="stats">Eyes rolled: <strong>{{ rolls }}</strong> · Ocular strain: <strong>{{ strain }}</strong></p>
    </section>

    <section class="meter-zone" aria-labelledby="meter-title">
      <h2 id="meter-title">Official Enthusiasm Meter</h2>
      <div class="meter" role="meter" :aria-valuenow="enthusiasm" aria-valuemin="0" aria-valuemax="100" :aria-valuetext="`${enthusiasm} percent, ${meterLabel}`">
        <span class="fill" :style="{ width: `${enthusiasm}%` }" />
      </div>
      <p class="meter-read">{{ enthusiasm }}% · {{ meterLabel }}</p>
      <button v-if="!cracked" type="button" class="probe" @click="probe">Ask if they really don't care</button>
      <p class="probe-reply" aria-live="polite">{{ probeReply }}</p>
      <div v-if="cracked" class="cracked" aria-live="polite">
        <p class="crack-head">Memo retracted. The Department of Whatever cares a lot, actually.</p>
        <p>US$20 buys {{ netsFor(20) }} nets. That is a family or two sleeping safer, every night, for years. We are not being sarcastic. We checked.</p>
        <a class="crack-give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Give, sincerely ↗</a>
      </div>
    </section>

    <section class="cta">
      <p class="meter-label">Our enthusiasm level</p>
      <div class="meter" aria-hidden="true"><span /></div>
      <p class="meter-note">(It is higher than it looks. We just do not show it.)</p>
      <a class="give" :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">Fine. Donate, I guess. →</a>
      <p class="url">{{ fundraiserLabel }}</p>
      <p class="fine">
        Donations go directly to the Against Malaria Foundation. Rainbow Butterflies never touches the money, which, frankly,
        is a relief for everyone. Sources: {{ facts.whoSource }}; Against Malaria Foundation ({{ facts.asOf }}).
      </p>
    </section>
  </main>
</template>

<style scoped>
.sarcastic{min-height:100dvh;overflow-x:hidden;padding:clamp(18px,5vw,56px) clamp(14px,4vw,48px) 130px;color:#3a3f48;font-family:Arial,Helvetica,sans-serif;background:repeating-linear-gradient(0deg,transparent 0 39px,rgba(0,0,0,.035) 39px 40px),linear-gradient(#d4d7dc,#c3c7ce)}
.memo,.eye-zone,.cta{max-width:820px;margin:0 auto}
.memo{padding:clamp(16px,4vw,32px);background:#f1f1ee;border:1px solid #a8adb6;box-shadow:4px 4px 0 #9aa0aa}
.memo-head{display:grid;gap:2px;padding-bottom:12px;border-bottom:2px solid #3a3f48;font-family:'Courier New',Courier,monospace;font-size:.86rem}
.memo-head p{margin:0}
.memo-head span{display:inline-block;min-width:92px;font-weight:700}
.toggle-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:16px 0 4px}
.switch{display:inline-flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border:2px solid #3a3f48;border-radius:999px;background:#fff;font:inherit;font-size:.9rem;color:#3a3f48;cursor:pointer}
.switch:focus-visible,.eye-btn:focus-visible,.give:focus-visible{outline:3px solid #2a5bd7;outline-offset:3px}
.knob{position:relative;width:38px;height:20px;border-radius:999px;background:#9aa0aa;transition:background .2s}
.knob::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s}
.switch[aria-checked='true'] .knob{background:#3a7d44}
.switch[aria-checked='true'] .knob::after{transform:translateX(18px)}
.hint{font-size:.78rem;font-style:italic;color:#6b7280}
.lines{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:16px}
.snark{margin:0;font-family:'Courier New',Courier,monospace;font-size:clamp(1rem,3.6vw,1.2rem);line-height:1.4;font-weight:700;color:#2b2f36}
h1.snark{font-size:clamp(1.6rem,6vw,2.5rem);line-height:1.1;letter-spacing:-.02em}
.sincere{margin:0;overflow:hidden;opacity:0;transform:translateX(-24px);transition:opacity .35s,transform .35s,max-height .35s,margin .35s;max-height:0;font-size:.95rem;line-height:1.5}
.sincere.show{max-height:12em;margin-top:8px;opacity:1;transform:none;padding:6px 10px;background:#111;color:#ffe066;font-family:Verdana,Geneva,sans-serif}
.tag{font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:#bbb}
.eye-zone{margin-top:22px;padding:clamp(16px,4vw,28px);text-align:center;background:#e4e6e9;border:1px dashed #8a909a}
.eye-zone h2{margin:0;font-family:'Courier New',Courier,monospace;font-size:1.3rem}
.eye-sub{margin:4px 0 14px;font-size:.8rem;color:#6b7280}
.eye-btn{display:inline-grid;justify-items:center;gap:6px;padding:12px 20px;border:2px solid #3a3f48;border-radius:12px;background:#fff;font:inherit;font-weight:700;color:#3a3f48;cursor:pointer;box-shadow:3px 3px 0 #3a3f48}
.eye-btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #3a3f48}
.eye{width:clamp(96px,30vw,140px);height:auto}
.white{fill:#fff;stroke:#3a3f48;stroke-width:4}
.pupil{fill:#2b2f36}
.glint{fill:#fff}
.lid{fill:none;stroke:#3a3f48;stroke-width:4;stroke-linecap:round}
.pupil-track{transform-origin:60px 60px;transform-box:view-box}
.pupil-track.rolling{animation:roll .9s cubic-bezier(.5,0,.3,1)}
@keyframes roll{0%{transform:rotate(0)}70%{transform:rotate(380deg)}100%{transform:rotate(360deg)}}
.remark{min-height:5.5em;margin:14px auto 0;max-width:560px}
.r-snark{margin:0;font-family:'Courier New',Courier,monospace;font-size:1.05rem;font-weight:700}
.r-honest{margin:6px 0 0;font-size:.9rem;color:#3a7d44}
.stats{margin:8px 0 0;font-size:.8rem;color:#6b7280}
.meter-zone{margin-top:22px;padding:clamp(16px,4vw,28px);text-align:center;background:#fff;border:1px solid #c9ccd2}
.meter-zone h2{margin:0;font-family:'Courier New',Courier,monospace;font-size:1.2rem}
.meter{position:relative;height:22px;margin:14px auto 0;max-width:460px;border:2px solid #3b4049;background:#eceef1;overflow:hidden}
.fill{position:absolute;inset:0 auto 0 0;background:repeating-linear-gradient(45deg,#e8a33d 0 10px,#f2c26b 10px 20px);transition:width .5s ease}
.meter-read{margin:6px 0 0;font-family:'Courier New',Courier,monospace;font-size:.85rem}
.probe{margin-top:12px;min-height:44px;padding:0 16px;border:2px solid #3b4049;background:#3b4049;color:#fff;font:700 .9rem 'Courier New',Courier,monospace;cursor:pointer}
.probe:focus-visible,.crack-give:focus-visible{outline:3px solid #e8a33d;outline-offset:3px}
.probe-reply{min-height:1.4em;margin:8px auto 0;max-width:520px;font-style:italic}
.cracked{margin:12px auto 0;max-width:560px;padding:14px;border:3px solid #e8a33d;background:#fff8ea;animation:pop .5s ease both}
.crack-head{margin:0 0 6px;font-weight:900}
.cracked p{margin:0 0 8px;line-height:1.5}
.crack-give{display:inline-block;padding:12px 20px;background:#e8a33d;color:#1d1f24;font-weight:900;text-decoration:none}
@keyframes pop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.fill{transition:none}.cracked{animation:none}}
.cta{margin-top:22px;text-align:center}
.meter-label{margin:0;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;color:#6b7280}
.meter{width:min(320px,100%);height:14px;margin:6px auto 0;border:2px solid #3a3f48;background:#fff}
.meter span{display:block;width:3%;height:100%;background:#9aa0aa}
.meter-note{margin:6px 0 16px;font-size:.75rem;font-style:italic;color:#6b7280}
.give{display:inline-block;max-width:100%;padding:14px 24px;border:2px solid #2b2f36;background:#5b6476;color:#fff;font-family:'Courier New',Courier,monospace;font-size:1.1rem;font-weight:700;text-decoration:none;box-shadow:4px 4px 0 #2b2f36}
.url{margin:8px 0 0;font-family:'Courier New',Courier,monospace;font-size:.82rem;word-break:break-all}
.fine{margin:16px auto 0;max-width:620px;font-size:.72rem;line-height:1.55;color:#5f6672}
@media(prefers-reduced-motion:reduce){
  .sarcastic *{animation:none!important;transition:none!important}
}
</style>
