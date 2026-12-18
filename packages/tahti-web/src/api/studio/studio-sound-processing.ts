import { i18n } from '@tahti-player/i18n';

import { mockSoundStore } from '../lazy-mock/studio__studio-mock';
import { isStudioMock } from '../mode';
import { requestJson } from './studio-request';

/** Queues processing again for a sound whose upload failed (status ERROR). */
export async function retrySoundProcessing(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const item = mockSoundStore.find((sound) => sound.id === id);
    if (!item || item.status !== 'ERROR') {
      return {
        ok: false,
        error: i18n.t('studio:studioStringsBatch38.onlyFailedRetry'),
      };
    }
    item.status = 'PENDING';
    item.processingError = null;
    return { ok: true };
  }
  try {
    await requestJson<{ id: string; status: 'PENDING' }>(
      `/api/me/sound/${encodeURIComponent(id)}/retry-processing`,
      { method: 'POST' },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('studio:studioStringsBatch38.couldNotRetryProcessing'),
    };
  }
}
