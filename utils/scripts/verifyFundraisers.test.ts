import { sectionOf } from '../siteSections.ts'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  FundraiserInputError,
  causeOf,
  cleanDonationUrl,
  cleanFundraiserInput,
  cleanReportInput,
  toFundraiserView,
} from '../fundraisersContract'

const source = (path: string) => readFileSync(path, 'utf8')

function rejects(run: () => unknown, field: string, label: string) {
  assert.throws(run, (error: unknown) => error instanceof FundraiserInputError && error.field === field, label)
}

// The shared rules: trusted donation sites only, no money on Rainbow.
assert.equal(cleanDonationUrl('https://www.gofundme.com/f/nets?utm_source=x#top').donationUrl, 'https://www.gofundme.com/f/nets')
assert.equal(cleanDonationUrl('https://www.againstmalaria.com/amibot').platform, 'againstmalaria')
for (const url of [
  'http://www.gofundme.com/f/nets',
  'https://gofundme.com.evil.example/f/nets',
  'https://user:pass@www.gofundme.com/f/nets',
  'https://www.paypal.com/donate/?hosted_button_id=1',
  'https://bit.ly/abc',
  'https://www.gofundme.com/',
  'javascript:alert(1)',
]) {
  rejects(() => cleanDonationUrl(url), 'donationUrl', `rejects ${url}`)
}

const valid = {
  title: 'Nets for Lakeside Village',
  summary: 'Our school is raising money for bed nets for every family in the village.',
  story:
    'Lakeside Village has had three malaria outbreaks in two years. Our parent group is raising money so every household gets a long-lasting net before the rainy season.',
  cause: 'health',
  beneficiary: 'Lakeside Primary School parent group',
  relation: 'organizer',
  donationUrl: 'https://www.gofundme.com/f/nets-for-lakeside',
  confirmed: true,
}
assert.equal(cleanFundraiserInput(valid).platform, 'gofundme')
rejects(() => cleanFundraiserInput({ ...valid, confirmed: false }), 'confirmed', 'poster must confirm')
rejects(() => cleanFundraiserInput({ ...valid, story: `${valid.story} Give at https://evil.example` }), 'story', 'no links in text')
rejects(() => cleanReportInput({ reason: 'nope' }), 'reason', 'report needs a known reason')
assert.equal(causeOf('nonsense').key, 'other')

// What the browser sees: bad links are dropped, owner fields only for owners.
const base = {
  id: 7,
  title: 'Nets',
  summary: 'A summary',
  story: 'A story',
  cause: 'health',
  beneficiary: 'School',
  relation: 'organizer',
  donationUrl: 'https://www.gofundme.com/f/nets',
  platform: 'gofundme',
  organizer: 'sam',
  approvedAt: null,
  updatedAt: '2026-12-12T00:00:00.000Z',
  status: 'pending',
  reviewNote: 'secret',
}
const publicView = toFundraiserView(base)
assert.ok(publicView)
assert.equal(publicView.status, undefined, 'status only for the owner')
assert.equal(publicView.reviewNote, undefined, 'review notes only for the owner')
assert.equal(toFundraiserView({ ...base, isOwner: true })?.reviewNote, 'secret')
assert.equal(toFundraiserView({ ...base, donationUrl: 'https://evil.example/f/nets' }), null, 'unsafe links never reach a page')

// Server routes go through the signed-in Rainbow session, never the admin key.
const routeDir = 'server/api/fundraisers'
const routes: string[] = []
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path)
    else routes.push(path)
  }
}
walk(routeDir)
assert.ok(routes.length >= 7, 'all fundraiser routes exist')
for (const route of [...routes, 'server/utils/fundraisers.ts']) {
  const text = source(route)
  assert.ok(!text.includes('KR_API_TOKEN'), `${route} never uses the admin key`)
  if (/\.(post|patch)\.ts$/.test(route) || route.endsWith('mine.get.ts')) {
    assert.ok(text.includes('startFundraiserRoute'), `${route} requires a Rainbow session`)
  }
}
assert.ok(source('server/utils/fundraisers.ts').includes('requireRainbowBff'))

// Pages: separate screens, safe outbound links, honest money copy.
for (const page of ['index.vue', 'new.vue', 'mine.vue', '[id]/index.vue', '[id]/edit.vue']) {
  assert.ok(existsSync(join('app/pages/fundraisers', page)), `page ${page} exists`)
}
const detail = source('app/pages/fundraisers/[id]/index.vue')
assert.ok(detail.includes('rel="noopener noreferrer nofollow"'), 'donate link opens safely')
assert.ok(detail.includes("Rainbow Butterflies doesn't collect money"), 'money copy stays honest')
assert.ok(detail.includes('isn\'t a guarantee'), 'review is not presented as a guarantee')
assert.ok(source('app/components/fundraiser-form.vue').includes('An administrator reviews every fundraiser'))
assert.equal(sectionOf('/fundraisers/new'), 'mission')

console.log('rainbow fundraisers ok')
