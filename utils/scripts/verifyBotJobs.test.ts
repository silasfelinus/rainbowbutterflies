import assert from 'node:assert/strict'
import { nextInfluence } from '../characterMix.ts'
import { beliefsOf, pace, type BotOptions } from '../collectiveContract.ts'
import { actionsFor, movedJob, nextJob, roomsFor, sameJobTwice, usualJobs } from '../botJobs.ts'

// The job form is filled in before anyone types (Silas, 2026-12-28): every
// proposal has to be one Kind Robots accepts as it stands.
const note = (label: string) => ({ label, text: `${label}.` })
const room = (slug: string, actions: string[], isPrivate = false) => ({
  slug, label: slug, isPrivate, isMature: false, actions,
  notes: Object.fromEntries(actions.map((action) => [action, [note(`${slug} ${action} first`), note(`${slug} ${action} second`)]])),
})
const options = {
  kinds: { TEXT: { label: 'Writer', actions: ['POST'] }, ART: { label: 'Artist', actions: ['IDEAS', 'PICTURE'] }, DIRECTOR: { label: 'Director', actions: ['FILM'] } },
  actions: { POST: { label: 'Write', detail: '', maxCount: 1 }, IDEAS: { label: 'Suggest', detail: '', maxCount: 6 }, PICTURE: { label: 'Draw', detail: '', maxCount: 4 }, FILM: { label: 'Film', detail: '', maxCount: 1 } },
  intervals: [60, 240, 480, 720, 1440],
  rooms: [room('plaza', ['POST', 'IDEAS', 'PICTURE']), room('films', ['POST', 'FILM']), room('den', ['POST', 'IDEAS', 'PICTURE'], true)],
} as unknown as BotOptions

assert.deepEqual(usualJobs(options, 'ART', false).map((job) => [job.room, job.action, job.count]), [['plaza', 'IDEAS', 3], ['plaza', 'PICTURE', 1]])
assert.equal(usualJobs(options, 'TEXT', false)[0]?.brief, 'plaza POST first.', 'the usual command is already written')
assert.deepEqual(usualJobs(options, 'TEXT', true).map((job) => job.room), ['den'], 'a private bot starts in a private forum')
assert.deepEqual(usualJobs(options, 'DIRECTOR', true), [], 'no proposal where nothing takes it')
assert.deepEqual(roomsFor(options, 'FILM', false).map((entry) => entry.slug), ['films'])

const ready = { room: 'films', action: 'POST', everyMinutes: 1440, count: 1, brief: '' }
const withReady = { ...options, usualJobs: { TEXT: ready } } as BotOptions
assert.deepEqual(usualJobs(withReady, 'TEXT', false), [ready], 'the job Kind Robots has ready goes first')
assert.deepEqual(usualJobs(withReady, 'TEXT', true).map((entry) => entry.room), ['den'], 'but never past a private bot’s own forums')

const job = usualJobs(options, 'TEXT', false)[0]!
assert.equal(movedJob(options, job, { room: 'films' }, false).brief, 'films POST first.', 'a ready-written command follows the forum')
assert.equal(movedJob(options, { ...job, brief: 'Rhyme.' }, { room: 'films' }, false).brief, 'Rhyme.', 'typed words stay')
assert.equal(movedJob(options, { ...job, brief: '' }, { room: 'films' }, false).brief, '', 'an empty command stays empty')
assert.equal(movedJob(options, job, {}, true).room, 'den', 'a bot turned private moves home')
const draws = movedJob(options, { ...usualJobs(options, 'ART', false)[0]!, count: 6 }, { action: 'PICTURE' }, false)
assert.deepEqual([draws.count, draws.everyMinutes, draws.brief], [1, 480, 'plaza PICTURE first.'])

assert.equal(nextJob(options, ['POST'], false, [job])?.room, 'films')
assert.equal(nextJob(options, ['FILM'], false, usualJobs(options, 'DIRECTOR', false)), null)

// Everyone can do every craft (Silas, 2026-12-29), what they are known for first.
assert.deepEqual(actionsFor(options, ['ART', 'TEXT', 'DIRECTOR']), ['IDEAS', 'PICTURE', 'POST', 'FILM'])
assert.equal(nextJob(options, actionsFor(options, ['DIRECTOR', 'TEXT', 'ART']), false, usualJobs(options, 'DIRECTOR', false))?.action, 'POST', 'a director without films left to make can write')
assert.deepEqual(beliefsOf({ philosophies: 'Stoicism: mind what is yours: nothing else; Ubuntu;' }), [{ name: 'Stoicism', says: 'mind what is yours: nothing else' }, { name: 'Ubuntu', says: '' }])
assert.equal(sameJobTwice([job, { ...job }]), true)
assert.equal(sameJobTwice(usualJobs(options, 'ART', false)), false)

assert.equal(pace({ action: 'POST', everyMinutes: 10080 }), 'once a week')
assert.equal(pace({ action: 'FILM', everyMinutes: 43200 }), 'every 30 days')
assert.equal(pace({ action: 'POST', everyMinutes: 240 }), 'about every 4 hours')

// Kind Robots uses the same influence drawer for every craft. An edited
// position may be kept but cannot displace the other crafts' choices.
const tastes = ['Nina Simone, Alice Coltrane', 'Frida Kahlo, Pablo Neruda', 'Björk, Rumi']
assert.equal(nextInfluence(tastes, 0, ['Pablo Neruda; Frida Kahlo', 'BjÖrk; Rumi'], () => 0), 0)
assert.equal(nextInfluence(tastes, 0, ['BjÖrk; Rumi'], () => 0), 1)
assert.equal(nextInfluence(tastes, undefined, ['Alice Coltrane, Nina Simone', 'Pablo Neruda; Frida Kahlo', 'Björk, Rumi'], () => 0), -1)
console.log('bot job and character mix contracts ok')
