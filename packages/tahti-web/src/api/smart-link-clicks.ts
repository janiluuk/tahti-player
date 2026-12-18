import { fetchApi } from './fetch-api';
import { isStudioMock } from './mode';

export function recordSmartLinkClick(
  smartLinkSlug: string,
  platform: string,
): void {
  if (isStudioMock()) {
    return;
  }
  const referer =
    typeof document !== 'undefined' && document.referrer
      ? document.referrer.slice(0, 2000)
      : undefined;
  void fetchApi('/api/smartlink/click', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      smartLinkSlug,
      platform: platform.toLowerCase().slice(0, 32),
      ...(referer ? { referer } : {}),
    }),
  }).catch(() => undefined);
}
