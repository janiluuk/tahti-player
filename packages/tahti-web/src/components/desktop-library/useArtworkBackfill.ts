import { useState } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import { formatNumber } from '../../lib/locale';
import type {
  NativeArtworkBackfill,
  NativeArtworkBackfillResult,
} from '../../lib/nativeLibrary';
import { libraryT } from '../../lib/webT';

const TOAST_ID = 'library-artwork-backfill';

const tracks = (count: number) =>
  libraryT()('library:desktopLib30k.tracks', { count, n: formatNumber(count) });

function report(result: NativeArtworkBackfillResult) {
  const withoutArt = result.checked - result.found - result.cacheFull;
  const details = [
    withoutArt > 0
      ? libraryT()('library:desktopLib30k.noEmbeddedPicture', {
          tracks: tracks(withoutArt),
        })
      : '',
    result.cacheFull > 0
      ? libraryT()('library:desktopLib30k.cacheFull', {
          tracks: tracks(result.cacheFull),
        })
      : '',
  ]
    .filter(Boolean)
    .join(' ');
  const description = details || undefined;
  if (result.cancelled) {
    toast.info(
      i18n.t('web:toasts.stoppedFoundArtworkFor', {
        count: tracks(result.found),
      }),
      {
        id: TOAST_ID,
        description,
      },
    );
  } else if (result.checked === 0) {
    toast.success(i18n.t('web:toasts.noTracksMissingArtwork'), {
      id: TOAST_ID,
    });
  } else {
    toast.success(
      i18n.t('web:toasts.foundArtworkFor', { count: tracks(result.found) }),
      {
        id: TOAST_ID,
        description,
      },
    );
  }
}

/**
 * Runs the native "find missing artwork" job with a progress toast that can
 * cancel it; `onChanged` refreshes the table so new covers show up.
 */
export function useArtworkBackfill(
  backfill: NativeArtworkBackfill | undefined,
  onChanged: () => void,
) {
  const [running, setRunning] = useState(false);

  const start = async () => {
    if (!backfill || running) {
      return;
    }
    setRunning(true);
    const cancel = {
      label: libraryT()('library:desktopLib30k.cancel'),
      onClick: (event: { preventDefault: () => void }) => {
        event.preventDefault();
        void backfill.cancel();
      },
    };
    toast.loading(i18n.t('web:batch56.lookingForArtwork'), {
      id: TOAST_ID,
      action: cancel,
    });
    const unsubscribe = backfill.onProgress(({ done, total }) => {
      toast.loading(
        i18n.t('web:batch56.lookingForArtworkProgress', {
          done: formatNumber(done),
          total: formatNumber(total),
        }),
        { id: TOAST_ID, action: cancel },
      );
    });
    try {
      report(await backfill.start());
      onChanged();
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : libraryT()('library:desktopLib30k.couldNotFindArtwork'),
        { id: TOAST_ID },
      );
    } finally {
      unsubscribe();
      setRunning(false);
    }
  };

  return { available: Boolean(backfill), running, start };
}
