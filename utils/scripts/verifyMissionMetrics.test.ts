import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  kindRobotsMissionEventBody,
  MISSION_PITCHES,
  missionAttributionFromQuery,
  normalizeMissionDimension,
  normalizeMissionEventInput,
  pitchShareUrl,
} from '../missionMetricsContract.js'
import { malariaVibes } from '../../app/data/malariaVibes.ts'

assert.equal(normalizeMissionDimension(' Bluesky / Launch ', 'direct'), 'bluesky-launch')
assert.deepEqual(
  missionAttributionFromQuery({
    utm_source: 'Bluesky',
    utm_campaign: 'Open Social Pilot',
  }),
  { source: 'bluesky', campaign: 'open-social-pilot' },
)
assert.deepEqual(
  missionAttributionFromQuery({
    utm_source: 'someone@example.com',
    utm_campaign: 'visitor-9f8e7d6c',
  }),
  { source: 'other', campaign: 'other' },
)
assert.deepEqual(missionAttributionFromQuery({}), {
  source: 'direct',
  campaign: 'none',
})
assert.deepEqual(
  normalizeMissionEventInput({
    event: 'fundraiser_click',
    source: 'Newsletter',
    campaign: 'Butterfly Bounty',
    placement: 'Hero',
    visitorId: 'must-never-forward',
  }),
  {
    event: 'fundraiser_click',
    source: 'newsletter',
    campaign: 'butterfly-bounty',
    placement: 'hero',
    pitch: 'none',
    channel: 'none',
  },
)

// Visits and fundraiser clicks must keep the old four-field body so they still
// work against a Kind Robots build that predates pitch votes.
assert.deepEqual(
  Object.keys(
    kindRobotsMissionEventBody(
      normalizeMissionEventInput({ event: 'visit', pitch: 'classic' })!,
    ),
  ),
  ['event', 'source', 'campaign', 'placement'],
)

const share = normalizeMissionEventInput({
  event: 'pitch_share',
  placement: 'pitch',
  pitch: 'Quiz Show',
  channel: 'WhatsApp',
  visitorId: 'must-never-forward',
})!
assert.deepEqual(kindRobotsMissionEventBody(share), {
  event: 'pitch_share',
  source: 'direct',
  campaign: 'none',
  placement: 'pitch',
  pitch: 'quiz-show',
  channel: 'whatsapp',
})
assert.deepEqual(
  kindRobotsMissionEventBody(
    normalizeMissionEventInput({ event: 'pitch_upvote', pitch: 'noir', channel: 'x' })!,
  ),
  {
    event: 'pitch_upvote',
    source: 'direct',
    campaign: 'none',
    placement: 'unknown',
    pitch: 'noir',
  },
)
assert.equal(normalizeMissionEventInput({ event: 'pitch_upvote' }), null)
assert.equal(
  normalizeMissionEventInput({ event: 'pitch_downvote', pitch: 'not-a-vibe' })?.pitch,
  'other',
)

// The checked-in pitch vocabulary must match the vibes on the site.
assert.deepEqual(
  MISSION_PITCHES.filter((pitch) => pitch !== 'none' && pitch !== 'other'),
  malariaVibes.map((vibe) => vibe.slug),
)

const sharedUrl = new URL(pitchShareUrl('https://rainbowbutterflies.org/malaria/punk', 'facebook'))
assert.equal(sharedUrl.searchParams.get('utm_source'), 'meta')
assert.equal(sharedUrl.searchParams.get('utm_campaign'), 'pitch-share')
assert.deepEqual(missionAttributionFromQuery(Object.fromEntries(sharedUrl.searchParams)), {
  source: 'meta',
  campaign: 'pitch-share',
})
const copiedUrl = new URL(pitchShareUrl('https://rainbowbutterflies.org/malaria/punk', 'copy'))
assert.equal(copiedUrl.searchParams.get('utm_source'), null)
assert.equal(copiedUrl.searchParams.get('utm_campaign'), 'pitch-share')

const [pluginSource, bffSource, summarySource, pitchesSource, votesSource, shareSource, vibePage] =
  await Promise.all([
    readFile('app/plugins/mission-metrics.client.ts', 'utf8'),
    readFile('server/api/mission/event.post.ts', 'utf8'),
    readFile('server/api/mission/summary.get.ts', 'utf8'),
    readFile('server/api/mission/pitches.get.ts', 'utf8'),
    readFile('app/composables/useMalariaVotes.ts', 'utf8'),
    readFile('app/components/malaria/share-sheet.vue', 'utf8'),
    readFile('app/pages/malaria/[vibe].vue', 'utf8'),
  ])

assert.match(pluginSource, /const SEEN_KEY = 'rb_seen'/)
assert.match(pluginSource, /const VISIT_DAY_KEY = 'rb_visit_day'/)
assert.match(pluginSource, /localStorage\.getItem/)
assert.match(pluginSource, /localStorage\.setItem/)
assert.doesNotMatch(pluginSource, /document\.cookie/)
assert.match(pluginSource, /navigator\.sendBeacon/)
assert.match(pluginSource, /fundraiser_click/)
assert.match(pluginSource, /normalizeMissionSource/)
assert.match(pluginSource, /normalizeMissionCampaign/)
assert.doesNotMatch(pluginSource, /document\.referrer|navigator\.userAgent|fingerprint|crypto\.randomUUID/i)
assert.doesNotMatch(pluginSource, /visitorId|userId|sessionId/i)

assert.match(bffSource, /normalizeMissionEventInput/)
assert.match(bffSource, /Forward only the normalized allowlisted shape/)
assert.doesNotMatch(bffSource, /getHeader\(|getCookie\(|authorization\s*:/i)
assert.match(bffSource, /kindRobotsMissionEventBody\(input\)/)
assert.match(summarySource, /days must be an integer from 1 to/)

assert.match(pluginSource, /missionPitchEvent/)
assert.match(pitchesSource, /\/api\/v1\/mission\/pitches/)
assert.match(pitchesSource, /statusCode = 503/)
assert.match(votesSource, /pitch_upvote_undo/)
assert.match(votesSource, /pitch_downvote_undo/)
assert.match(votesSource, /localStorage\.setItem/)
assert.doesNotMatch(votesSource, /visitorId|userId|sessionId|crypto\.randomUUID|fingerprint/i)
assert.match(shareSource, /'pitch_share'/)
assert.match(shareSource, /track\('copy'\)/)
assert.match(shareSource, /track\('device'\)/)
assert.match(shareSource, /@click="track\(link\.id\)"/)
assert.match(vibePage, /<MalariaVoteStrip/)
assert.match(vibePage, /:pitch="vibe\.slug"/)

console.log('Rainbow mission metrics contract: OK')
