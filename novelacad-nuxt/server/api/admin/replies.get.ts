export default defineEventHandler(async (event) => {
  await requireAdminSession(event)
  const { type, id } = getQuery(event)
  if (type !== 'message' && type !== 'registration') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid type.' })
  }
  const db = getDb()
  const res = await db.execute({
    sql: `SELECT id, to_email, subject, body, sent_by, status, sent_at
          FROM replies WHERE source_type = ? AND source_id = ? ORDER BY id DESC`,
    args: [String(type), Number(id)],
  })
  return res.rows
})
