import assert from 'node:assert/strict'
import test from 'node:test'
import { readCharacterPortrait } from '../../server/utils/characterPortraitResponse.ts'

const max = 12 * 1024 * 1024
const bytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const image = (body: BodyInit, headers: HeadersInit = {}) => new Response(body, { headers: { 'content-type': 'image/png', ...headers } })

test('rejects invalid and over-limit declared content before reading', async () => {
  assert.equal(await readCharacterPortrait(image(bytes, { 'content-length': String(max + 1) })), null)
  assert.equal(await readCharacterPortrait(image(bytes, { 'content-type': 'image/svg+xml' })), null)
  assert.equal(await readCharacterPortrait(image('Pretends to be a PNG')), null)
  assert.deepEqual((await readCharacterPortrait(image(bytes)))?.body, Buffer.from(bytes))
})

test('cancels an oversized streamed response even if the server omits content-length', async () => {
  let sent = false
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.enqueue(sent ? new Uint8Array(max) : bytes)
      sent = true
    },
    cancel() { cancelled = true },
  })
  assert.equal(await readCharacterPortrait(image(stream)), null)
  assert.equal(cancelled, true)
})