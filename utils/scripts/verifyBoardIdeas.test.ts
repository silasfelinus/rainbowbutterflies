import assert from 'node:assert/strict'
import { boardIdeaUpstream, parseBoardIdeaWrite } from '../boardIdeas.ts'

const base = '/api/v1/forum/community-ideas/'
for (const board of ['the-collective', 'fifteen-seconds']) {
  assert.equal(boardIdeaUpstream(board, 'GET'), base + board)
  assert.equal(boardIdeaUpstream(board, 'POST'), base + board)
  assert.equal(boardIdeaUpstream(board + '/3/vote', 'PUT'), base + board + '/3/vote')
  assert.equal(boardIdeaUpstream(board + '/3', 'PATCH'), '/api/admin/forum/community-ideas/' + board + '/3')
  for (const [path, method] of [
    [board + '/3', 'GET'], [board + '/3/garbage', 'PATCH'], [board + '/3/vote/extra', 'PUT'],
    [board + '/0', 'PATCH'], [board + '/2147483648', 'PATCH'], [board + '/..', 'PATCH'],
    [board + '/', 'GET'], [board, 'DELETE'], ['private-room', 'POST'], ['social', 'GET'],
  ]) assert.equal(boardIdeaUpstream(path!, method!), null)
}
assert.deepEqual(parseBoardIdeaWrite('POST', { title: ' Stage ', body: ' Go ' }), { title: 'Stage', body: 'Go' })
for (const extra of ['official', 'weight', 'author', 'userId', 'board']) {
  assert.equal(parseBoardIdeaWrite('POST', { title: 'Stage', body: 'Go', [extra]: true }), null)
}
assert.equal(parseBoardIdeaWrite('POST', { title: '', body: 'Go' }), null)
assert.equal(parseBoardIdeaWrite('POST', { title: 'Stage', body: 'x'.repeat(1001) }), null)
assert.deepEqual(parseBoardIdeaWrite('PUT', { voted: true }), { voted: true })
assert.equal(parseBoardIdeaWrite('PUT', { voted: 'false' }), null)
assert.deepEqual(parseBoardIdeaWrite('PATCH', { official: false }), { official: false })
assert.deepEqual(parseBoardIdeaWrite('PATCH', { published: true }), { published: true })
assert.equal(parseBoardIdeaWrite('PATCH', { published: true, official: true }), null)
console.log('Board ideas contract: OK')
