import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import { checkClubView, issueClubView } from '../../server/utils/clubView'

test('only earned Club states receive anonymous, bounded invitation-view capability', () => {
  const secret = randomBytes(32).toString('hex')
  const now = 10_000
  for (const state of ['clue', undefined, 'eligible', 'denied']) {
    assert.equal(issueClubView(state, secret, now), null)
  }
  assert.equal(issueClubView('joined', '', now), null)
  for (const state of ['invited', 'joined']) {
    const token = issueClubView(state, secret, now)!
    assert.equal(checkClubView(token, secret, now), true)
    assert.deepEqual(Object.keys(JSON.parse(Buffer.from(token.split('.')[0]!, 'base64url').toString('utf8'))),
      ['v', 'aud', 'exp'])
    assert.equal(checkClubView(token + 'x', secret, now), false)
    assert.equal(checkClubView(token, '', now), false)
    assert.equal(checkClubView(token, 'x'.repeat(40), now), false)
    assert.equal(checkClubView(token, secret, now + 86_400_000), false)
    assert.equal(checkClubView(token, secret, now - 1), false)
  }
})
