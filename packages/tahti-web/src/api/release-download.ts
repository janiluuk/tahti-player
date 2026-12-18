import { i18n } from '@tahti-player/i18n';

import { listenerFingerprint } from '../lib/listenerFingerprint';
import { webT } from '../lib/webT';
import { isStudioMock } from './mode';
import { requestJson, RequestJsonError } from './request-json';
import type { TrackAccessGate } from './track-detail-types';

/** One release track as `GET /api/v1/r/:slug` returns it. `audioUrl` is
 * null when the viewer can't play it, and `gate` says why (subscriber-only
 * or paid). `credits` is raw JSON: `[{ role, name, artistUsername? }]`. */
export type SmartLinkTrack = {
  id?: string;
  soundId?: string | null;
  title: string;
  position: number;
  durationSec?: number | null;
  isrc?: string | null;
  audioUrl?: string | null;
  gate?: TrackAccessGate | null;
  credits?: unknown;
  /** Track-row extras for tracks linked to a Tahti sound (tahti-org #1018). */
  genre?: string | null;
  peaks?: number[] | null;
  downloadsEnabled?: boolean;
  likeCount?: number;
  playCount?: number;
  downloadCount?: number;
  commentCount?: number;
  stems?: Array<{
    id: string;
    role: string;
    durationSec?: number | null;
    audioUrl?: string | null;
    playUrl?: string | null;
  }>;
};

/** Presigned URL for one published release track; the API applies the
 * linked sound's subscriber/purchase and follow/share gates and download
 * rate limits. `unlockSoundId` is the track to clear a follow/share gate on. */
export async function downloadReleaseTrack(
  smartLinkSlug: string,
  trackId: string,
): Promise<
  | { ok: true; url: string }
  | { ok: false; error: string; unlockSoundId?: string }
> {
  if (isStudioMock()) {
    return { ok: true, url: 'https://example.com/mock-download.opus' };
  }
  try {
    const path = `/api/v1/releases/${encodeURIComponent(smartLinkSlug)}/tracks/${encodeURIComponent(trackId)}/download?fp=${encodeURIComponent(listenerFingerprint())}`;
    const { data: body } = await requestJson<{
      url?: string;
      error?: string;
      gates?: string[];
      soundId?: string;
    }>(path);
    if (body.url) {
      return { ok: true, url: body.url };
    }
    return {
      ok: false,
      error: body.error ?? i18n.t('web:batch56.downloadFailed'),
      ...(body.gates?.length && body.soundId
        ? { unlockSoundId: body.soundId }
        : {}),
    };
  } catch (err) {
    if (err instanceof RequestJsonError) {
      const body = err.body as
        | {
            error?: string;
            gates?: string[];
            soundId?: string;
          }
        | undefined;
      return {
        ok: false,
        error: body?.error ?? err.message,
        ...(body?.gates?.length && body.soundId
          ? { unlockSoundId: body.soundId }
          : {}),
      };
    }
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.downloadFailed'),
    };
  }
}
