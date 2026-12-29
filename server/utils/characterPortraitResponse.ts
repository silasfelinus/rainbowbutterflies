const MAX_PORTRAIT_BYTES = 12 * 1024 * 1024
const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const jpeg = [0xff, 0xd8, 0xff]

const isImageType = (type: string) => type === 'image/webp' || type === 'image/png' || type === 'image/jpeg'

function validSignature(type: string, body: Uint8Array): boolean {
  if (type === 'image/png') return png.every((byte, i) => body[i] === byte)
  if (type === 'image/jpeg') return jpeg.every((byte, i) => body[i] === byte)
  return body.length >= 12 && Buffer.from(body.subarray(0, 4)).toString('latin1') === 'RIFF' &&
    Buffer.from(body.subarray(8, 12)).toString('latin1') === 'WEBP'
}

export async function readCharacterPortrait(response: Response) {
  const type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? ''
  const announced = response.headers.get('content-length')
  if (!isImageType(type) || !response.body || (announced !== null &&
      (!/^\d+$/.test(announced) || Number(announced) <= 0 || Number(announced) > MAX_PORTRAIT_BYTES))) {
    await response.body?.cancel().catch(() => {})
    return null
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let count = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      count += value.byteLength
      if (count > MAX_PORTRAIT_BYTES) {
        await reader.cancel().catch(() => {})
        return null
      }
      chunks.push(value)
    }
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
  const body = Buffer.concat(chunks, count)
  return validSignature(type, body) ? { type, body } : null
}