import { i18n } from '@tahti-player/i18n';

import { isStudioMock } from './mode';
import { requestJson } from './request-json';

type Result = { ok: true } | { ok: false; error: string };

async function put(
  path: string,
  body: unknown,
  fallback: string,
): Promise<Result> {
  if (isStudioMock()) {
    return { ok: true };
  }
  try {
    await requestJson(path, { method: 'PUT', body: JSON.stringify(body) });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : fallback };
  }
}

/** Order of the public Tracks tab (`Sound.trackOrder`). */
export const reorderPublicTracks = (ids: string[]) =>
  put(
    '/api/me/sound/reorder',
    { ids },
    i18n.t('web:apiErrors.couldNotSaveTrackOrder'),
  );

/** Order of the artist page's collection grid
 * (`Collection.publicProfileOrder`, by slug). */
export const reorderProfileCollections = (slugs: string[]) =>
  put(
    '/api/me/collections/reorder',
    { slugs },
    i18n.t('web:batch54.couldNotSaveOrder'),
  );
