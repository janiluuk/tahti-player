import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import { streamFailureDescription } from '../lib/streamFailure';
import { usePlayerStore } from '../stores/playerStore';

/** Says so when playback fails, once per failure: a stream that won't load
 * otherwise only flips the play button back. Offers Try again to reload the
 * current queue item without touching the rest of the queue. */
export function usePlaybackErrorToast(title: string | undefined) {
  const status = usePlayerStore((s) => s.status);
  const isLive = usePlayerStore((s) => s.isLive);
  const failure = usePlayerStore((s) => s.failure);
  const currentId = usePlayerStore((s) => s.currentId);
  const reloadNonce = usePlayerStore((s) => s.reloadNonce);
  const announced = useRef<string | null>(null);

  useEffect(() => {
    if (status !== 'error') {
      if (status === 'playing') {
        announced.current = null;
      }
      return;
    }
    const key = `${currentId ?? ''}:${reloadNonce}:${failure?.reason ?? ''}:${failure?.status ?? ''}`;
    if (announced.current === key) {
      return;
    }
    announced.current = key;
    toast.error(
      isLive
        ? `${
            title
              ? i18n.t('web:playbackErrorToast.namedStationUnavailable', {
                  title,
                })
              : i18n.t('web:playbackErrorToast.stationUnavailable')
          } ${
            failure
              ? streamFailureDescription(failure)
              : i18n.t('web:batch52.streamOffAir')
          }`
        : title
          ? i18n.t('web:playbackErrorToast.namedTrackFailed', { title })
          : i18n.t('web:playbackErrorToast.trackFailed'),
      {
        id: 'playback-error',
        action: {
          label: i18n.t('web:actions.tryAgain'),
          onClick: () => usePlayerStore.getState().retry(),
        },
      },
    );
  }, [status, isLive, currentId, reloadNonce, title, failure]);
}
