// Raster covers for public pitches only. Existing signed-off images are never overwritten.
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { malariaVibes } from '../../app/data/malariaVibes.ts'

const later = process.argv.includes('--later-public')
let cards = malariaVibes
if (later) {
  const { MALARIA_STAGES } = await import('../malariaProgressRules.ts')
  const { findSecretVibe } = await import('../../server/data/secretVibes/index.ts')
  cards = MALARIA_STAGES.slice(1).flat().map(slug => {
    const spec = findSecretVibe(slug)
    if (!spec) throw new Error('Missing regular pitch spec: ' + slug)
    const { name, emoji, tagline, palette: { from, to } } = spec
    return { slug, name, emoji, tagline, from, to }
  })
}
const out = new URL('../../public/share/against-malaria/' + (later ? 'v1/' : ''), import.meta.url)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.PROBE_CHROMIUM || undefined })
try {
  const page = await browser.newPage()
  for (const vibe of cards) {
    const path = new URL(vibe.slug + '.jpg', out)
    if (await stat(path).catch(() => null)) continue
    const base64 = await page.evaluate(({ slug, name, from, to, tagline, emoji }) => {
      const c = document.createElement('canvas')
      c.width = 1200
      c.height = 630
      const ctx = c.getContext('2d')
      const bg = ctx.createLinearGradient(110, 550, 1160, 30)
      bg.addColorStop(0, '#171725')
      bg.addColorStop(.55, '#262037')
      bg.addColorStop(1, from)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 1200, 630)

      const rect = (x, y, w, h, r, color) => {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = color; ctx.fill()
      }
      const text = (s, x, y, font, color) => {
        ctx.font = font; ctx.fillStyle = color; ctx.fillText(s, x, y)
      }
      const wrap = (s, max, font) => {
        ctx.font = font
        const lines = ['']
        for (const word of s.split(' ')) {
          const next = [lines.at(-1), word].filter(Boolean).join(' ')
          if (lines.at(-1) && ctx.measureText(next).width > max) lines.push(word)
          else lines[lines.length - 1] = next
        }
        return lines
      }
      ctx.strokeStyle = '#ffffff24'
      ctx.lineWidth = 2
      ctx.beginPath(); ctx.roundRect(26, 26, 1148, 578, 32); ctx.stroke()
      ctx.save()
      ctx.translate(962, 300)
      for (let i = 0; i < 5; i++) {
        ctx.strokeStyle = i % 2 ? from : to
        ctx.globalAlpha = .72 - i * .1
        ctx.beginPath(); ctx.ellipse(0, 0, 228 + i * 15, 174 + i * 22, -.65, 0, 2 * Math.PI); ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.rotate(slug === 'sarcastic' ? -.12 : .08)
      rect(-145, -139, 300, 300, 38, '#00000055')
      rect(-156, -150, 300, 300, 38, '#fff6eb')
      rect(-144, -138, 276, 276, 29, to)
      if (slug === 'sarcastic') {
        rect(-112, -100, 212, 196, 10, '#fffaf3')
        text('OFFICE MEMO', -91, -60, '900 23px monospace', '#252533')
        for (let i = 0; i < 4; i++) rect(-90, -39 + i * 18, 155 - i * 20, 3, 1, '#9d97a1')
        rect(-81, 47, 148, 31, 6, '#e7c4c2')
        text('NOTED.', -53, 69, '900 20px monospace', '#592a35')
      } else {
        rect(-115, -106, 218, 204, 100, '#fff6eb')
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        text(emoji, -6, 2, '120px "Segoe UI Emoji", "Noto Color Emoji", sans-serif', '#272035')
      }
      ctx.restore()

      rect(75, 77, 50, 5, 2, to)
      text('RAINBOW BUTTERFLIES', 76, 113, '800 23px sans-serif', '#fff4eb')
      text('AGAINST MALARIA', 74, 217, '900 53px sans-serif', '#fff4eb')
      text('BUT MAKE IT…', 78, 273, '800 25px sans-serif', '#f1dce9')
      const titleStyle = '900 60px sans-serif'
      const lines = wrap(name, 680, titleStyle)
      lines.forEach((line, i) => text(line, 73, 354 + i * 65, titleStyle, '#ffffff'))
      const captionStyle = '500 26px sans-serif'
      wrap(tagline, 660, captionStyle).forEach((line, i) => text(line, 78, 354 + lines.length * 65 + i * 30, captionStyle, '#fff1e9'))
      text('RAINBOWBUTTERFLIES.ORG', 78, 556, '700 18px monospace', '#ffe5f1')
      return c.toDataURL('image/jpeg', .86).split(',')[1]
    }, vibe)
    await writeFile(path, Buffer.from(base64, 'base64'))
    console.log(vibe.slug)
  }
} finally {
  await browser.close()
}
