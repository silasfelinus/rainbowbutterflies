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
  rooms: [room('the-collective', 'The Collective'), room('introductions', 'Introductions')],
  isAdmin: true, canMature: false, mix: {}, checkpoints: [], loras: [], videoLoras: [],
}
const CARD = {
  id: 7, kind: 'TEXT', name: 'Fixture Finch', imageUrl: null, bio: 'Tunes pianos for people who swear nothing is wrong with theirs.',
  inspirations: '', style: 'Warm and exact.', statement: 'I look for the one string that is off.', role: 'The kind critic.', isPublic: true, isMature: false,
  loraCount: 0, madeBy: 'route-probe-fixture', mine: true, enabled: true, approved: true, schedules: [], siblings: [], canText: false,
}

export async function probeBotJobs({ page, base, viewport, capture, fail }) {
  let schedules = []
  let sent = []
  await page.route('**/api/collective/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/api/collective/', '')
    const bot = { ...CARD, schedules }
    const settings = { ...bot, avatarImage: null, loras: [], checkpoints: [], dailyPictures: 12, picturesAsked: 0, film: null }
    if (request.method() !== 'GET') {
      const body = request.postDataJSON()
      sent = [...sent, { path, body }]
      if (path === 'bots/7') schedules = body.schedules.map((job, index) => ({ ...job, id: index + 1, roomLabel: 'The Collective', isPrivate: false, nextRunAt: null }))
      return route.fulfill({ json: path === 'bots/jobs' ? { changed: 1, skipped: [] } : { bot: { ...settings, schedules } } })
    }
    if (path === 'bots/options') return route.fulfill({ json: OPTIONS })
    if (path === 'bots') return route.fulfill({ json: { bots: [bot], nextCursor: null } })
    if (path === 'bots/7') return route.fulfill({ json: { bot, settings, runs: [] } })
    return route.fulfill({ json: { works: [], nextCursor: null, rooms: [], canMakePrivate: true } })
  })

  // Yours is a switch in the gallery, and a bot without a job opens on one.
  await page.goto(`${base}/bots`, { waitUntil: 'networkidle' })
  await page.getByRole('switch', { name: 'Only mine' }).check({ force: true })
  await page.waitForURL('**show=mine**')
  await capture(page, viewport, 'bots-mine')
  await page.getByRole('link', { name: /Fixture Finch/ }).click()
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
  await capture(page, viewport, 'bot-job-editing')
  await page.getByRole('switch', { name: 'Edit' }).uncheck({ force: true })
  // The usual job goes out as it stands.
  await page.getByRole('button', { name: 'Put Fixture Finch to work' }).click()
  await page.getByText('Saved.', { exact: true }).waitFor()
  const job = sent[0]?.body?.schedules?.[0]
  if (sent.length !== 1 || sent[0].body.enabled !== true || job?.room !== 'the-collective' || job?.everyMinutes !== 240 || job?.brief !== 'Answer in The Collective, please.') {
    fail(`bot job @ ${viewport.name}: sent ${JSON.stringify(sent).slice(0, 400)}`)
  }

  // The same card for several bots at once.
  await page.goto(`${base}/bots?show=mine&choose=1`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Fixture Finch/ }).click()
  await page.getByRole('button', { name: 'Give them a job' }).click()
  await page.getByRole('heading', { name: 'A job for Fixture Finch' }).waitFor()
  await capture(page, viewport, 'bots-several')
  await page.getByRole('button', { name: 'Put them to work' }).click()
  await page.getByText('1 bot has a new job.').waitFor()
  if (sent.at(-1)?.path !== 'bots/jobs' || sent.at(-1).body.ids[0] !== 7) fail(`bot job @ ${viewport.name}: several was not sent`)
  await page.unroute('**/api/collective/**')
  console.log(`ok bot jobs ${viewport.name}: ready as written, forum swap, edit switch, sent untouched, several at once`)
}
