import assert from 'node:assert/strict'
import { MENU } from '../siteSections.ts'
import { existsSync, readFileSync } from 'node:fs'

const mission = readFileSync('app/pages/mission.vue', 'utf8')
const config = readFileSync('nuxt.config.ts', 'utf8')
const home = readFileSync('app/pages/index.vue', 'utf8')

// The pitch showcase stays first. AMI and giving share one collapsed disclosure.
assert.ok(MENU.some((item) => item.href === '/mission'))
assert.match(mission, /<header class="pitch-hero">[\s\S]*?href="\/malaria"/)
assert.doesNotMatch(mission, /href="\/fundraisers"|class="mission-note"|>The mission</i)
const disclosures = [...mission.matchAll(/<details([^>]*)>([\s\S]*?)<\/details>/g)]
assert.equal(disclosures.length, 1)
const [, attributes, disclosure] = disclosures[0]!
assert.doesNotMatch(attributes, /\bopen\b/)
assert.match(disclosure!, /<summary>About AMI and where donations go<\/summary>/)
assert.match(disclosure!, /AMI \u00b7 Declared AI[\s\S]*?Donations go to the Against Malaria fundraiser itself/)
assert.match(disclosure!, /:href="fundraiserUrl"/)
assert.doesNotMatch(disclosure!, /href="\/economy"/)
assert.doesNotMatch(home, /href="\/economy"/)

// AMI's declared-AI identity and direct-donation boundary are non-negotiable product truth.
assert.match(mission, /AMI \u00b7 Declared AI/)
assert.match(mission, /does not present itself as a human being/i)
assert.match(mission, /Donations go to the Against Malaria fundraiser itself/i)
assert.match(mission, /Rainbow Butterflies and AMI do not process those donations/i)
assert.match(mission, /Token spending does not currently count as a malaria donation/i)
assert.doesNotMatch(mission, /creator econom|creator share|payout|revenue sharing/i)
assert.equal(existsSync('app/pages/economy.vue'), false)
assert.match(config, /'\/economy': \{ redirect: '\/mission' \}/)
assert.match(mission, /const fundraiserUrl = config\.public\.fundraiserUrl/)
assert.doesNotMatch(mission, /stripe\.com|checkout\/session|payment_intent/i)

console.log('Rainbow Mission truth and legacy redirect contract: OK')
