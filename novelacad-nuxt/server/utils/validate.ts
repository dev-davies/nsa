export function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Exactly one address: no commas, spaces or angle brackets, so a form
// submission can never fan out to several recipients.
export function isEmail(value: unknown): boolean {
  return typeof value === 'string'
    && value.length <= 254
    && /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/.test(value)
}

// Keep in step with the options in app/pages/registration.vue
export const COURSES = [
  'Solar Design and Installation',
  'Solarpreneurship and Business Management',
  'Repair and Maintenance',
  'HSE (Health, Safety, and Environment) Management',
  'Research and Automation',
  'Web Design and Development',
  'App Development',
  'Digital Marketing',
]

export function assertTextFields(body: Record<string, unknown>, limits: Record<string, number>) {
  for (const [field, max] of Object.entries(limits)) {
    const value = body[field]
    if (value === undefined || value === null || value === '') continue
    if (typeof value !== 'string' || value.length > max) {
      throw createError({ statusCode: 400, statusMessage: 'One of the fields is invalid or too long.' })
    }
  }
}
