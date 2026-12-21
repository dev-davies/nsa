export default defineEventHandler(async (event) => {
  const session = await requireAdminSession(event)
  const { type, id, subject, body } = await readBody(event)

  if (type !== 'message' && type !== 'registration') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid email type.' })
  }
  const subj = String(subject ?? '').trim()
  const text = String(body ?? '').trim()
  if (!subj || !text) {
    throw createError({ statusCode: 400, statusMessage: 'Subject and message are required.' })
  }
  if (subj.length > 200 || text.length > 10000 || /[\r\n]/.test(subj)) {
    throw createError({ statusCode: 400, statusMessage: 'Subject or message is invalid or too long.' })
  }

  const db = getDb()
  const table = type === 'message' ? 'messages' : 'registrations'
  const nameCol = type === 'message' ? 'name' : 'full_name'
  const res = await db.execute({
    sql: `SELECT ${nameCol} AS name, email FROM ${table} WHERE id = ?`,
    args: [id],
  })
  const recipient = res.rows[0] as unknown as { name: string; email: string } | undefined
  if (!recipient) throw createError({ statusCode: 404, statusMessage: 'Recipient not found.' })

  const config = useRuntimeConfig()
  const siteUrl = config.siteUrl as string
  const sentBy = (session.data?.adminUsername as string) || 'admin'
  const firstName = String(recipient.name).trim().split(/\s+/)[0] || 'there'

  let status = 'sent'
  let error: string | null = null
  try {
    await sendMail({
      to: recipient.email,
      subject: subj,
      text: `Hi ${firstName},\n\n${text}\n\nWarm regards,\nThe Novel Academy Team`,
      html: adminReplyHtml(siteUrl, firstName, text),
    })
  } catch (e: any) {
    status = 'failed'
    error = e?.message || 'Unknown mail error'
    console.error('[Mailer] Failed to send admin reply:', e)
  }

  await db.execute({
    sql: `INSERT INTO replies (source_type, source_id, to_email, subject, body, sent_by, status, error, sent_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+1 hours'))`,
    args: [type, id, recipient.email, subj, text, sentBy, status, error],
  })

  if (status === 'failed') {
    throw createError({ statusCode: 502, statusMessage: 'Email could not be sent. Check the mail settings and try again.' })
  }
  return { status: 'success', message: `Email sent to ${recipient.email}.` }
})
