/**
 * Turns whatever staff pasted into a meeting's link box into a safe web address,
 * or null when there is nothing usable.
 *
 * Handles the things people actually paste: a whole Google Meet invitation with
 * the address somewhere inside it, an address without the "https://", and one
 * copied from the host's address bar, whose "?authuser=1" is about their account.
 * Only http(s) is ever returned, so nothing else can end up behind a button.
 */
export function joinLink(value?: string): string | null {
  const text = (value ?? '').trim();
  if (!text) return null;

  const meet = text.match(/\bmeet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/i)?.[1];
  if (meet) return `https://meet.google.com/${meet.toLowerCase()}`;

  const found = text.match(/https?:\/\/[^\s<>"']+/i)?.[0];
  const candidate = found
    ? found.replace(/[).,;]+$/, '')
    : /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(text)
      ? `https://${text}`
      : null;
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
    return isWeb && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}
