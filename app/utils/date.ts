export function formatDate(input?: string): string {
  if (!input) return ''
  const d = new Date(input)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    // Frontmatter dates are date-only strings, which parse as UTC midnight.
    // Format in UTC too, or timezones west of UTC show the previous day.
    timeZone: 'UTC'
  }).format(d)
}
