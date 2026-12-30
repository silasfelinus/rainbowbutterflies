// Safari's media stack probes bytes=0-1 before seeking. Nitro static assets
// answer a Range request with 200, so serve this one fixed short score here.
export default defineEventHandler(async (event) => {
  assertMethod(event, 'GET', true)
  const stored = await useStorage('assets:server').getItemRaw('captain-canopy-v1.mp3')
  if (!(stored instanceof Uint8Array) || !stored.length) {
    throw createError({ statusCode: 404, statusMessage: 'Track unavailable' })
  }
  const size = stored.length
  setResponseHeaders(event, {
    'content-type': 'audio/mpeg',
    'accept-ranges': 'bytes',
    'cache-control': 'public, max-age=31536000, immutable',
  })
  const range = getHeader(event, 'range')
  const match = range?.match(/^bytes=(\d*)-(\d*)$/)
  if (range) {
    const endValue = match?.[2] ? Number(match[2]) : size - 1
    const start = match?.[1] ? Number(match[1]) : Math.max(0, size - endValue)
    const end = match?.[1] ? Math.min(endValue, size - 1) : size - 1
    if (!match || (!match[1] && !match[2]) || (!match[1] && endValue === 0)
      || !Number.isSafeInteger(start) || !Number.isSafeInteger(endValue) || start > end) {
      setResponseStatus(event, 416)
      setResponseHeader(event, 'content-range', 'bytes */' + size)
      return null
    }
    setResponseStatus(event, 206)
    setResponseHeader(event, 'content-range', 'bytes ' + start + '-' + end + '/' + size)
    setResponseHeader(event, 'content-length', end - start + 1)
    return event.method === 'HEAD' ? send(event, '') : stored.subarray(start, end + 1)
  }
  setResponseHeader(event, 'content-length', size)
  return event.method === 'HEAD' ? send(event, '') : stored
})
