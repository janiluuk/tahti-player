import { i18n } from '@tahti-player/i18n';

import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import { logClientEvent } from './clientLogs';

/** Feeds player and session changes into Settings → Logs. */
export function startClientLogEvents(): () => void {
  let lastPlayer = usePlayerStore.getState();
  const unsubscribePlayer = usePlayerStore.subscribe((state) => {
    const prev = lastPlayer;
    lastPlayer = state;
    if (state.currentId !== prev.currentId && state.currentId) {
      const item = state.queue.find((q) => q.id === state.currentId);
      const title = item?.track.title ?? state.currentId;
      const artist = item?.track.artists.map((a) => a.name).join(', ');
      logClientEvent(
        'info',
        'playback',
        artist
          ? i18n.t('web:clientLogs.nowPlayingWithArtist', { title, artist })
          : i18n.t('web:clientLogs.nowPlaying', { title }),
      );
    }
    if (state.status !== prev.status && state.status === 'error') {
      logClientEvent(
        'error',
        'playback',
        state.error ?? i18n.t('web:batch57.playbackFailedUnknown'),
      );
    }
    if (state.queue.length !== prev.queue.length) {
      logClientEvent(
        'debug',
        'queue',
        i18n.t('web:clientLogs.queueChanged', {
          previous: prev.queue.length,
          next: state.queue.length,
        }),
      );
    }
  });

  let lastUserId = useAuthStore.getState().user?.id ?? null;
  const unsubscribeAuth = useAuthStore.subscribe((state) => {
    const userId = state.user?.id ?? null;
    if (userId === lastUserId) {
      return;
    }
    lastUserId = userId;
    logClientEvent(
      'info',
      'auth',
      state.user
        ? i18n.t('web:clientLogs.signedInAs', {
            username: state.user.username,
          })
        : i18n.t('web:clientLogs.signedOut'),
    );
  });

  return () => {
    unsubscribePlayer();
    unsubscribeAuth();
  };
}
