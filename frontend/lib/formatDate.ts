/**
 * Formats a CMS date for display: "2026-11-21" -> "21 November 2026".
 *
 * Anything that is not an ISO date is returned untouched. Editors also type
 * dates as free text ("April 2026"), and JavaScript would happily parse that
 * into a made-up "1 April 2026".
 */
export function formatDate(value?: string): string {
  if (!value) return '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    // A bare date is midnight UTC; without this it shows as the day before to
    // anyone west of London.
    timeZone: 'UTC',
  });
}
