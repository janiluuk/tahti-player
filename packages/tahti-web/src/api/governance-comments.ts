import { i18n } from '@tahti-player/i18n';

import { requestJson } from './client-request';
import { updateMockMotionComments } from './governance-member';
import { isForceMock } from './mode';

export async function removeMotionComment(
  motionId: string,
  commentId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    let found = false;
    updateMockMotionComments(motionId, (comments) =>
      comments.map((c) => {
        if (c.id !== commentId) {
          return c;
        }
        found = true;
        return { ...c, body: '', removed: true };
      }),
    );
    return found
      ? { ok: true }
      : { ok: false, error: i18n.t('web:apiErrors.commentNotFound') };
  }
  try {
    await requestJson(
      `/api/v1/governance/motions/${encodeURIComponent(motionId)}/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch55.couldNotRemoveComment'),
    };
  }
}
