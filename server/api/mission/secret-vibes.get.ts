import { defineEventHandler } from 'h3'
import { listFoundSecretVibes } from '../../utils/secretVibeUnlocks'
import { findSecretVibe, secretVibeTile } from '../../data/secretVibes'

// Hidden pitch styles that visitors have found, as picker tiles. Styles
// nobody has found yet are never listed or counted.
export default defineEventHandler(async (event) => {
  try {
    const rows = await listFoundSecretVibes()
    event.node.res.setHeader('Cache-Control', 'public, max-age=15')
    return {
      success: true,
      data: {
        tiles: rows.map((row) => secretVibeTile(findSecretVibe(row.slug)!, row.unlockedOn)),
      },
    }
  } catch {
    event.node.res.statusCode = 503
    return { success: false, data: null }
  }
})
