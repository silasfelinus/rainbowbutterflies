// Give a bot a job in a real browser, against stand-in answers: no real bot,
// forum or Kind Robots account is touched.
const notes = (...labels) => labels.map(label => ({ label, text: `${label}, please.` }))
const room = (slug, label, more = {}) => ({
  slug, label, isPrivate: false, isMature: false, actions: ['POST', 'IDEAS', 'PICTURE'],
  notes: { POST: notes(`Answer in ${label}`, `Start in ${label}`), IDEAS: notes('Fresh ideas'), PICTURE: notes('Something fresh') }, ...more,
})
const OPTIONS = {
  kinds: { TEXT: { label: 'Writer', actions: ['POST'] }, ART: { label: 'Artist', actions: ['IDEAS', 'PICTURE'] }, DIRECTOR: { label: 'Director', actions: ['FILM'] } },
  actions: { POST: { label: 'Write', detail: '', maxCount: 1 }, IDEAS: { label: 'Suggest pictures', detail: '', maxCount: 6 }, PICTURE: { label: 'Make pictures', detail: '', maxCount: 4 }, FILM: { label: 'Make a film', detail: '', maxCount: 1 } },
  builtIn: { POST: ['Who they are', 'The forum’s rules'] },
  intervals: [60, 120, 240, 480, 720, 1440], filmShots: [3, 4, 5], limits: { loras: 8, checkpoints: 12, pictures: 48 },
  rooms: [room('the-collective', 'The Collective'), room('introductions', 'Introductions'), room('fifteen-seconds', 'We Gave AI 15 Seconds', { actions: ['POST', 'FILM'] })],
  isAdmin: true, canMature: false, mix: {}, checkpoints: [], loras: [], videoLoras: [],
}
const face = (hue) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="hsl(${hue} 60% 45%)"/><circle cx="256" cy="230" r="120" fill="hsl(${hue + 40} 80% 78%)"/><circle cx="215" cy="215" r="12"/><circle cx="297" cy="215" r="12"/><path d="M205 270q51 45 102 0" fill="none" stroke="#000" stroke-width="10"/></svg>`)}`
const craft = (kind, inspirations, style, more = {}) => ({ kind, inspirations, style, statement: '', role: '', loraCount: 0, isSuggested: false, loras: [], checkpoints: [], ...more })
const CARD = {
  crafts: [
    craft('TEXT', 'James Baldwin, Nadia Boulanger', 'Warm and exact.', { role: 'The kind critic.' }),
    craft('ART', 'Jacob Lawrence, Vilhelm Hammershøi', 'Quiet rooms in low sun.'),
    craft('DIRECTOR', 'Agnès Varda, Mati Diop', 'Hands at work in close-up.'),
  ],
  education: 'Four years at a conservatory, then a longer education from other people’s pianos.',
  philosophers: 'Simone Weil, Iris Murdoch, Aristotle',
  philosophies: 'Attention as love: looking at a thing properly is already a kindness; The golden mean: a string can be too tight as well as too loose',
  id: 7, kind: 'TEXT', name: 'Fixture Finch', imageUrl: null, bio: 'Tunes pianos for people who swear nothing is wrong with theirs.',
  inspirations: '', style: 'Warm and exact.', statement: 'I look for the one string that is off.', role: 'The kind critic.', isPublic: true, isMature: false,
  loraCount: 0, madeBy: 'route-probe-fixture', mine: true, enabled: true, approved: true, schedules: [], canText: false,
}

// Neighbors for the gallery, one for each color a card can wear.
const NEIGHBORS = Array.from({ length: 12 }, (_, index) => ({
  ...CARD, id: 100 + index, kind: ['TEXT', 'ART', 'DIRECTOR'][index % 3], imageUrl: index % 4 === 3 ? null : face(index * 30), name: `${['Odalys', 'Bartholomew', 'Juniper', 'Wilhelmina'][index % 4]} ${['Finch-Moreau', 'Oyelaran', 'Vasquez-Lund', 'Threadneedle'][index % 4]}`,
  mine: false, isMature: index === 5, madeBy: 'silas', canText: true,
}))

export async function probeBotJobs({ page, base, viewport, capture, screenshotOf, fail }) {
  let schedules = []
  let sent = []
  await page.route('**/api/collective/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/api/collective/', '')
    const bot = { ...CARD, schedules }
    const settings = { ...bot, avatarImage: null, loras: [], checkpoints: [], dailyPictures: 12, picturesAsked: 0, film: { shots: 4, music: '', videoLoras: [] } }
    if (request.method() !== 'GET') {
      const body = request.postDataJSON()
      sent = [...sent, { path, body }]
      if (path === 'bots/7') schedules = body.schedules.map((job, index) => ({ ...job, id: index + 1, roomLabel: 'The Collective', isPrivate: false, nextRunAt: null }))
      return route.fulfill({ json: path === 'bots/jobs' ? { changed: 1, skipped: [] } : { bot: { ...settings, schedules } } })
    }
    if (path === 'bots/options') return route.fulfill({ json: OPTIONS })
    if (path === 'bots') return route.fulfill({ json: { bots: request.url().includes('mine=1') ? [bot] : NEIGHBORS, nextCursor: null } })
    if (path === 'bots/7') return route.fulfill({ json: { bot, settings, runs: [] } })
    return route.fulfill({ json: { works: [], nextCursor: null, rooms: [], canMakePrivate: true } })
  })

  // A card turns over to its back, and Escape or Back puts it down again.
  await page.goto(`${base}/characters`, { waitUntil: 'networkidle' })
  await capture(page, viewport, 'characters')
  await page.getByRole('link', { name: /Odalys/ }).first().click()
  const back = page.getByRole('dialog', { name: 'Odalys Finch-Moreau' })
  await back.getByText('looking at a thing properly is already a kindness').waitFor()
  await back.getByRole('tab', { name: /Art/ }).click()
  await back.getByText('Quiet rooms in low sun.').waitFor()
  await page.waitForTimeout(700)
  if (screenshotOf) await page.screenshot({ path: screenshotOf(viewport, 'character-back') })
  const last = back.getByText('Quiet rooms in low sun.')
  await last.scrollIntoViewIfNeeded()
  if (!await back.getByRole('button', { name: '← Back' }).isVisible()) fail(`character card @ ${viewport.name}: Back is not in view`)
  await page.keyboard.press('Escape')
  await back.waitFor({ state: 'detached' })

  // Yours is a switch in the gallery, and one without a job opens on one.
  await page.goto(`${base}/bots`, { waitUntil: 'networkidle' })
  await page.getByRole('switch', { name: 'Only mine' }).check({ force: true })
  await page.waitForURL('**show=mine**')
  await capture(page, viewport, 'bots-mine')
  await page.getByRole('link', { name: /Fixture Finch/ }).click()
  await page.getByRole('dialog').getByRole('link', { name: /Jobs and edit/ }).click()
  await page.waitForURL('**/characters/7?tab=edit')
  await page.getByRole('heading', { name: 'A job, ready to go' }).waitFor()
  if (!await page.getByText(CARD.bio).first().isVisible()) fail(`bot job @ ${viewport.name}: bio is not shown as written`)
  if (await page.getByLabel('Bio').count()) fail(`bot job @ ${viewport.name}: fields show before Edit`)
  if (!await page.getByText('“Answer in The Collective, please.”').isVisible()) fail(`bot job @ ${viewport.name}: command is not filled in`)
  await capture(page, viewport, 'bot-job-ready')
  await page.getByLabel('Where').selectOption('introductions')
  await page.getByText('“Answer in Introductions, please.”').waitFor()
  await page.getByLabel('Where').selectOption('the-collective')
  await page.getByRole('switch', { name: 'Edit' }).check({ force: true })
  await page.getByLabel('Bio').waitFor()
  if (await page.getByLabel('What they believe').inputValue() !== CARD.philosophies) fail(`character edit @ ${viewport.name}: beliefs are not filled in`)
  if (await page.getByLabel(/^Job/).locator('option').count() !== 4) fail(`character edit @ ${viewport.name}: not every job is on offer`)
  await capture(page, viewport, 'bot-job-editing')
  await page.getByRole('switch', { name: 'Edit' }).uncheck({ force: true })
  // The usual job goes out as it stands.
  await page.getByRole('button', { name: 'Put Fixture Finch to work' }).click()
  await page.getByText('Saved.', { exact: true }).waitFor()
  const job = sent[0]?.body?.schedules?.[0]
  if (sent.length !== 1 || sent[0].body.enabled !== true || job?.room !== 'the-collective' || job?.everyMinutes !== 240 || job?.brief !== 'Answer in The Collective, please.') {
    fail(`bot job @ ${viewport.name}: sent ${JSON.stringify(sent).slice(0, 400)}`)
  }

  if (sent[0]?.body?.crafts?.length !== 0) fail(`bot job @ ${viewport.name}: crafts nobody touched were sent`)

  // One craft changed: only that one goes out.
  await page.goto(`${base}/characters/7?tab=edit`, { waitUntil: 'networkidle' })
  await page.locator('summary').filter({ hasText: 'Craft settings' }).click()
  await page.getByRole('tab', { name: /Films/ }).click()
  await page.getByLabel('The look of their films').fill('Slow pans over a piano workshop.')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByText('Saved.', { exact: true }).waitFor()
  const changed = sent.at(-1).body
  if (changed.style !== CARD.style || changed.crafts.length !== 1 || changed.crafts[0].kind !== 'DIRECTOR' || changed.crafts[0].style !== 'Slow pans over a piano workshop.') {
    fail(`character craft @ ${viewport.name}: sent ${JSON.stringify(changed).slice(0, 600)}`)
  }

  // The same job for several at once.
  await page.goto(`${base}/bots?show=mine&choose=1`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Fixture Finch/ }).click()
  await page.getByRole('button', { name: 'Give them a job' }).click()
  await page.getByRole('heading', { name: 'A job for Fixture Finch' }).waitFor()
  await capture(page, viewport, 'bots-several')
  // The picker scrolls the form into view while a sticky action bar stays on
  // screen. Activate the actual button with the keyboard so in-progress
  // scrolling or a full-page screenshot cannot retarget the click.
  const submit = page.getByRole('button', { name: 'Put them to work', exact: true })
  await submit.locator('xpath=self::button[not(@disabled)]').waitFor()
  const receipt = page.waitForResponse(response =>
    new URL(response.url()).pathname === '/api/collective/bots/jobs' && response.request().method() === 'POST')
  await submit.press('Enter')
  if (!(await receipt).ok()) fail(`bot job @ ${viewport.name}: bulk request failed`)
  const bulk = sent.at(-1)
  if (bulk?.path !== 'bots/jobs' || bulk.body.ids.length !== 1 || bulk.body.ids[0] !== 7 || bulk.body.job?.action !== 'POST') {
    fail(`bot job @ ${viewport.name}: expected exactly one assigned writing job`)
  }
  await page.getByRole('status').filter({ hasText: /^1 character has a new job\.$/ }).waitFor()
  await page.unroute('**/api/collective/**')
  console.log(`ok bot jobs ${viewport.name}: ready as written, forum swap, edit switch, sent untouched, several at once`)
}
