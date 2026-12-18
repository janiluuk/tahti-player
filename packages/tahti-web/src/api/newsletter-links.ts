import { i18n } from '@tahti-player/i18n';

import { fetchApi } from './fetch-api';
import { isStudioMock } from './mode';

export async function unsubscribeFromNewsletter(
  token: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    return { ok: true };
  }
  try {
    const res = await fetchApi(
      `/api/newsletter/unsubscribe/${encodeURIComponent(token)}`,
      { redirect: 'manual' },
    );
    if (res.type === 'opaqueredirect' || res.ok || res.status === 302) {
      return { ok: true };
    }
    return {
      ok: false,
      error:
        res.status === 404
          ? i18n.t('web:batch54.unsubscribeInvalid')
          : i18n.t('web:apiErrors.couldNotUnsubscribeStatus', {
              status: res.status,
            }),
    };
  } catch {
    return { ok: false, error: i18n.t('web:batch54.couldNotReachTahti') };
  }
}
