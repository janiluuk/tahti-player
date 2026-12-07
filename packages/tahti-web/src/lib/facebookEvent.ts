const FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'mbasic.facebook.com',
  'web.facebook.com',
  'fb.me',
]);

/** The canonical `https://www.facebook.com/events/<id>/` link when `url`
 * points at a Facebook event, otherwise null. */
export function facebookEventUrl(
  url: string | null | undefined,
): string | null {
  if (!url) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (!FACEBOOK_HOSTS.has(parsed.hostname.toLowerCase())) {
    return null;
  }
  const id = parsed.pathname.match(/\/events\/(\d{6,})/)?.[1];
  return id ? `https://www.facebook.com/events/${id}/` : null;
}
