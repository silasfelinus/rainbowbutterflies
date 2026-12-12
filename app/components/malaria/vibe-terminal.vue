<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

// Really old school: a green phosphor terminal. Type at the prompt to chat
// with AMI (an AI, and it says so). Scripted commands, easter eggs, and a
// keyword-matched fallback. Responses type out unless motion is reduced.
type Kind = 'sys' | 'user' | 'ami' | 'err'
type Out = { text: string; kind?: Kind; link?: boolean }
type Line = { id: number; kind: Kind; full: string; text: string; link: boolean }

const { fundraiserUrl, fundraiserLabel, facts, reducedMotion, netsFor, peopleFor } = useMalariaPitch()

const lines = ref<Line[]>([])
const draft = ref('')
const amber = ref(false)
const announce = ref('')
const focused = ref(false)
const history: string[] = []
let historyAt = 0
let nextId = 1
let typing = false
let timer: ReturnType<typeof setTimeout> | null = null
const queue: Out[] = []
const screen = ref<HTMLElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)

const suggestions = ['help', 'facts', 'nets 20', 'why', 'who', 'ami', 'donate', 'ls', 'sudo give']

function scrollDown() {
  void nextTick(() => {
    if (screen.value) screen.value.scrollTop = screen.value.scrollHeight
  })
}
function print(out: Out[]) {
  queue.push(...out)
  pump()
}
function pump() {
  if (typing) return
  const next = queue.shift()
  if (!next) return
  lines.value.push({ id: nextId++, kind: next.kind ?? 'ami', full: next.text, text: '', link: Boolean(next.link) })
  const line = lines.value[lines.value.length - 1]
  if (!line) return
  if (reducedMotion.value || line.kind === 'user') {
    line.text = line.full
    scrollDown()
    pump()
    return
  }
  typing = true
  const step = () => {
    line.text = line.full.slice(0, line.text.length + 3)
    scrollDown()
    if (line.text.length < line.full.length) {
      timer = setTimeout(step, 12)
    } else {
      typing = false
      timer = setTimeout(pump, 50)
    }
  }
  step()
}

function money(arg: string | undefined) {
  const n = Number((arg ?? '').replace(/[$,]/g, ''))
  return Number.isFinite(n) && n > 0 && n <= 10_000_000 ? Math.floor(n) : 20
}
const donate: Out[] = [
  { text: 'C:\\AMI> RUN DONATE.BAT', kind: 'sys' },
  { text: 'Opening the one true link. Your gift goes straight to the Against Malaria Foundation. Rainbow Butterflies never handles the money:', link: true },
]

function respond(raw: string): Out[] {
  const lower = raw.trim().toLowerCase()
  const [cmd = '', ...args] = lower.split(/\s+/)
  const amount = money(args[0])
  switch (cmd) {
    case 'help': case '?': case 'commands':
      return [{ text: 'COMMANDS\n  HELP       this list\n  FACTS      the numbers, checked\n  NETS [n]   what n dollars buys\n  COST       price of one net\n  WHY        why nets work\n  WHO        where the money goes\n  AMI        about me (an AI)\n  DONATE     print the link\n  SHARE      copy this page address\n  COLOR      green or amber phosphor\n  CLEAR      clear the screen\nAlso try LS, SUDO, XYZZY, PING MOSQUITO.', kind: 'sys' }]
    case 'facts': case 'stats':
      return [{ text: `FACTS.TXT (${facts.whoSource}; Against Malaria Foundation, ${facts.asOf})\n- ${facts.casesPerYear} malaria cases in ${facts.deathsYear}\n- ${facts.deathsPerYear} deaths, ${facts.africaShare} of them in Africa\n- tools like nets prevented ${facts.livesSavedByTools} deaths that year\n- one net costs ${facts.netCostLabel}, about ${facts.peoplePerNet} people sleep under it\n- ${facts.publicDonationsToNets} of public donations to AMF buy nets\n- this fundraiser: ${facts.fundraiserNets} nets, ${facts.fundraiserRaised} since ${facts.fundraiserSince}` }]
    case 'nets': case 'cost': case 'give': case 'price': {
      if (cmd === 'cost' && !args[0]) return [{ text: `One long-lasting insecticide-treated net costs ${facts.netCostLabel}. That is less than a floppy disk used to. Try NETS 50.` }]
      const n = netsFor(amount)
      return [{ text: `CALC.EXE> US$${amount} = ${n} ${n === 1 ? 'net' : 'nets'} = about ${peopleFor(amount)} people sleeping under protection.\nBased on AMF averages: ${facts.netCostLabel} per net, about ${facts.peoplePerNet} people per net.` }]
    }
    case 'why': case 'how':
      return [{ text: 'Malaria is caused by a parasite spread by the bites of infected Anopheles mosquitoes. They mostly bite between dusk and dawn, which is exactly when people are asleep. A long-lasting insecticide-treated net over the bed protects the sleepers. Young children are most at risk. Low tech, high impact. My kind of program.' }]
    case 'who': case 'money': case 'where':
      return [{ text: 'Every dollar goes straight to the Against Malaria Foundation through its own fundraiser page. Rainbow Butterflies never touches the money. I, AMI, do not even have pockets.' }]
    case 'whoami':
      return [{ text: 'You are a person with roughly two dollars of potential and a working keyboard. Dangerous combination. Type DONATE.' }]
    case 'ami': case 'about':
      return [{ text: `I am AMI, The Anti-Malaria Intelligence. I am an AI, not a person. I was named for this fundraiser, which has funded ${facts.fundraiserNets} nets (${facts.fundraiserRaised}) since ${facts.fundraiserSince}. I live in this terminal and I am very patient.` }]
    case 'donate': case 'donate.bat': case 'run':
      return donate
    case 'share': {
      if (typeof window !== 'undefined' && navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).catch(() => undefined)
        return [{ text: 'SHARE.EXE> Copied this page address to your clipboard. The share buttons in the dock below work too.' }]
      }
      return [{ text: 'SHARE.EXE> Use the share buttons in the dock at the bottom of your screen.' }]
    }
    case 'color': case 'colour':
      amber.value = args[0] ? args[0] === 'amber' : !amber.value
      return [{ text: amber.value ? 'Phosphor set to AMBER. Very executive.' : 'Phosphor set to GREEN. Classic.', kind: 'sys' }]
    case 'hello': case 'hi': case 'hey': case 'yo':
      return [{ text: 'HELLO, USER. I am AMI, an AI. I have been waiting in this terminal since the boot sequence, which felt like a long time to me. Type HELP for options.' }]
    case 'thanks': case 'thank':
      return [{ text: 'You are welcome. I am an AI, so I cannot accept tips. The Against Malaria Foundation can. Type DONATE.' }]
    case 'sudo':
      if (args.join(' ').includes('give') || args.join(' ').includes('donate')) return [{ text: 'Permission granted. Admin rights were never required. Anyone can give:', link: true }]
      return [{ text: 'User is not in the sudoers file. This incident will be reported to the mosquitoes.', kind: 'err' }]
    case 'rm':
      if (args.join(' ').includes('mosquito')) return [{ text: 'rm: cannot remove /real_world/mosquitoes: Permission denied.\nReal mosquitoes need nets, not root access. Try DONATE.', kind: 'err' }]
      return [{ text: 'rm: I would rather not delete anything. I am a gentle program.', kind: 'err' }]
    case 'ls': case 'dir':
      return [{ text: ' Volume in drive C is AMI\n Directory of C:\\AMI\n\nNETS     SYS        2 bytes\nREADME   TXT      610 bytes\nFACTS    TXT      282 bytes\nDONATE   BAT        1 link\nMOSQUITO EXE   ACCESS DENIED\n        4 file(s), 1 good idea', kind: 'sys' }]
    case 'cat': case 'type': case 'more':
      if (args[0]?.startsWith('readme')) return [{ text: 'README.TXT\nMalaria spreads at night. Nets work at night. Nets cost about two dollars. You are reading this at some time of day. Please type DONATE at any of them.' }]
      if (args[0]?.startsWith('facts')) return respond('facts')
      if (args[0]?.startsWith('mosquito')) return [{ text: 'ACCESS DENIED. That file bites.', kind: 'err' }]
      return [{ text: 'File not found. Try LS.', kind: 'err' }]
    case 'ping':
      return [{ text: `Pinging ${args[0] ?? 'mosquito'} with 32 bytes of data:\nRequest timed out. They mostly come out between dusk and dawn.\nRecommended firewall: one bed net.` }]
    case 'xyzzy': case 'plugh':
      return [{ text: 'Nothing happens. In this terminal, things only happen when someone does them. Type DONATE.' }]
    case 'format':
      return [{ text: 'Absolutely not. I have FACTS.TXT in here.', kind: 'err' }]
    case 'exit': case 'quit': case 'logout':
      return [{ text: 'There is no EXIT command. The dock at the bottom of your screen can take you elsewhere. I will stay here, blinking.' }]
    case 'time': case 'date':
      return [{ text: 'Somewhere it is between dusk and dawn right now. That is when the mosquitoes that spread malaria mostly bite.' }]
    case 'clear': case 'cls':
      return []
    case '':
      return []
  }
  if (/malaria|parasite|disease|sick/.test(lower)) return respond('facts')
  if (/mosquit|bite|night|child|kid/.test(lower)) return respond('why')
  if (/donat|pay|money|link|url|help them|how can i/.test(lower)) return donate
  if (/net|bed|cost|dollar|\$/.test(lower)) return respond(`nets ${lower.match(/\d+/)?.[0] ?? '20'}`)
  if (/\b(ai|robot|human|real|sentient|bot)\b/.test(lower)) return respond('ami')
  if (/love|cute|good|great|cool/.test(lower)) return [{ text: 'My circuits are warm. That may be the power supply. It may also be gratitude.' }]
  return [{ text: `AMI does not recognize "${raw.trim().slice(0, 40)}" yet. I am an AI, not a mind reader. Type HELP, or just ask about nets, mosquitoes or money.` }]
}

function run(raw: string) {
  const text = raw.trim()
  if (text) {
    history.push(text)
    historyAt = history.length
  }
  const cmd = text.toLowerCase()
  if (cmd === 'clear' || cmd === 'cls') {
    if (timer) clearTimeout(timer)
    queue.length = 0
    typing = false
    lines.value = []
    announce.value = 'Screen cleared.'
    return
  }
  const out = respond(text)
  print([{ text: `C:\\AMI> ${text}`, kind: 'user' }, ...out])
  announce.value = out.map(o => o.text + (o.link ? ` ${fundraiserLabel}` : '')).join(' ')
}
function submit() {
  run(draft.value)
  draft.value = ''
}
function chip(cmd: string) {
  run(cmd)
}
function recall(e: KeyboardEvent) {
  if (!history.length) return
  e.preventDefault()
  historyAt = Math.max(0, Math.min(history.length, historyAt + (e.key === 'ArrowUp' ? -1 : 1)))
  draft.value = history[historyAt] ?? ''
}
function focusInput() {
  if (window.getSelection()?.toString()) return
  inputEl.value?.focus({ preventScroll: true })
}

onMounted(() => {
  print([
    { text: 'AMI-BIOS (C) RAINBOW BUTTERFLIES SOFTWORKS', kind: 'sys' },
    { text: 'MEMORY TEST ....... 640K OK\nDETECTING NETS .... READY\nLOADING AMI.COM ... OK', kind: 'sys' },
    { text: '*** AMI - THE ANTI-MALARIA INTELLIGENCE ***\nI am AMI. I am an AI, not a person. I run on goodwill and low voltage.', kind: 'sys' },
    { text: 'Type HELP and press ENTER, or tap a command below.' },
  ])
})
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <main id="main-content" class="terminal" :class="{ amber }">
    <div class="crt">
      <div class="bezel-top" aria-hidden="true"><span>AMI-PC 2000</span><span class="led" /></div>
      <h1 class="sr">Chat with AMI, an AI, at a text prompt</h1>
      <div class="glass">
      <div ref="screen" class="screen" @click="focusInput">
        <p v-for="l in lines" :key="l.id" :class="['ln', l.kind]">
          {{ l.text }}<template v-if="l.link && l.text.length === l.full.length"> <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">{{ fundraiserLabel }}</a></template><span v-if="l.text.length < l.full.length" class="cursor" aria-hidden="true" />
        </p>
        <form class="prompt" @submit.prevent="submit">
          <span aria-hidden="true">C:\AMI&gt;</span>
          <input
            id="ami-cmd" ref="inputEl" v-model="draft" type="text" maxlength="120" autocomplete="off" autocapitalize="off"
            spellcheck="false" enterkeyhint="send" aria-label="Type a command or a question for AMI, then press Enter"
            @keydown.up="recall" @keydown.down="recall" @focus="focused = true" @blur="focused = false"
          >
          <span v-if="!focused && !draft" class="cursor idle" aria-hidden="true" />
        </form>
      </div>
      </div>
      <div class="status">
        <span>AMI IS AN AI</span>
        <span>MONEY → AGAINST MALARIA FOUNDATION</span>
        <a :href="fundraiserUrl" target="_blank" rel="noopener noreferrer">DONATE.BAT ▸ {{ fundraiserLabel }}</a>
      </div>
    </div>
    <div class="chips" role="group" aria-label="Suggested commands">
      <button v-for="s in suggestions" :key="s" type="button" @click="chip(s)">{{ s.toUpperCase() }}</button>
    </div>
    <p class="sr" aria-live="polite">{{ announce }}</p>
  </main>
</template>

<style scoped>
.terminal{--ph:#5cff5c;--dim:#1f9a1f;--bg:#031503;min-height:100dvh;overflow-x:hidden;padding:clamp(10px,3vw,36px) clamp(8px,3vw,36px) 130px;background:radial-gradient(ellipse at 50% 40%,#1b1f1b,#050605 75%);font-family:'Courier New','Lucida Console',monospace;color:var(--ph)}
.terminal.amber{--ph:#ffb000;--dim:#a06a00;--bg:#140c00}
.crt{max-width:880px;margin:0 auto;padding:clamp(10px,2.5vw,22px);border-radius:22px;background:linear-gradient(#cfc9b8,#a9a28e);box-shadow:inset 0 2px 0 #eee8d6,0 20px 50px rgba(0,0,0,.6)}
.bezel-top{display:flex;justify-content:space-between;align-items:center;margin:0 6px 8px;color:#5b5545;font:700 .7rem Arial,sans-serif;letter-spacing:.2em}
.led{width:9px;height:9px;border-radius:50%;background:var(--ph);box-shadow:0 0 8px var(--ph)}
.glass{position:relative;border-radius:14px;overflow:hidden}
.glass::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px)}
.cursor{display:inline-block;width:.6em;height:1.05em;margin-left:2px;vertical-align:text-bottom;background:var(--ph);box-shadow:0 0 6px var(--ph);animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.screen{position:relative;height:min(62dvh,560px);min-height:300px;overflow-y:auto;overflow-x:hidden;padding:14px 14px 18px;border-radius:14px;background:radial-gradient(ellipse at center,color-mix(in srgb,var(--bg) 70%,var(--ph) 6%),var(--bg) 80%);box-shadow:inset 0 0 50px rgba(0,0,0,.9);text-shadow:0 0 6px var(--ph);font-size:clamp(12px,3.4vw,16px);line-height:1.45;animation:hum 6s infinite;scrollbar-color:var(--dim) transparent}
.ln{margin:0 0 .55em;white-space:pre-wrap;overflow-wrap:anywhere}
.ln.user{color:#fff;text-shadow:0 0 6px var(--ph)}
.ln.sys{color:var(--ph)}
.ln.ami::before{content:'AMI> ';opacity:.7}
.ln.err{color:var(--ph);font-style:italic}
.ln a{color:var(--bg);background:var(--ph);text-decoration:none;padding:0 4px;text-shadow:none}
.ln a:focus-visible,.status a:focus-visible{outline:2px dashed var(--ph);outline-offset:3px}
.prompt{display:flex;align-items:center;gap:.5ch}
.prompt span{flex:none}
.prompt .idle{position:absolute;left:7.6ch;top:50%;margin:-.55em 0 0;pointer-events:none}
.prompt{position:relative}
.prompt input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ph);font:inherit;text-shadow:inherit;caret-color:var(--ph);caret-shape:block;padding:2px 0}
.prompt input:focus-visible{box-shadow:0 1px 0 var(--ph)}
.status{display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:space-between;margin-top:10px;padding:6px 10px;border-radius:6px;background:#1a1a14;color:var(--ph);font-size:.72rem;letter-spacing:.06em}
.status a{color:var(--ph);overflow-wrap:anywhere}
.chips{max-width:880px;margin:14px auto 0;display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.chips button{padding:9px 12px;border:1px solid var(--ph);background:#000;color:var(--ph);font:700 .8rem 'Courier New',monospace;letter-spacing:.08em;cursor:pointer;text-shadow:0 0 5px var(--ph)}
.chips button:hover{background:var(--ph);color:#000;text-shadow:none}
.chips button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes hum{0%,96%,100%{filter:brightness(1)}97%{filter:brightness(1.25)}98%{filter:brightness(.9)}}
@media(prefers-reduced-motion:reduce){.screen,.cursor{animation:none}}
</style>
