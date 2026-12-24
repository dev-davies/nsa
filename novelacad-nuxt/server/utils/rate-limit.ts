import type { H3Event } from 'h3'

// Stored in the database because serverless instances do not share memory.
export async function rateLimit(event: H3Event, bucket: string, max: number, windowSec: number, subject?: string) {
  // Vercel sets x-forwarded-for itself, so clients cannot spoof it there.
  const who = subject ?? getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  const key = `${bucket}:${who}`
  const now = Math.floor(Date.now() / 1000)
  let count = 0

  try {
    const db = getDb()
    await db.execute({ sql: `DELETE FROM rate_limits WHERE expires_at <= ?`, args: [now] })
    await db.execute({ sql: `INSERT INTO rate_limits (key, expires_at) VALUES (?, ?)`, args: [key, now + windowSec] })
    const res = await db.execute({ sql: `SELECT COUNT(*) AS cnt FROM rate_limits WHERE key = ?`, args: [key] })
    count = Number(res.rows[0]?.cnt ?? 0)
  } catch (e) {
    // Do not take the forms offline if the limiter itself fails.
    console.error('[RateLimit] check failed:', e)
    return
  }

  if (count > max) {
    throw createError({ statusCode: 429, statusMessage: 'Too many attempts. Please try again later.' })
  }
}
