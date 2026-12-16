import { i18n, loadSettingsNamespace } from '@tahti-player/i18n';

import { usePlaybackPrefsStore } from '../../stores/playbackPrefsStore';
import { usePlayerStore } from '../../stores/playerStore';
import { isPlaybackActive, togglePlayback } from '../playbackControls';

export type TrayAction = 'toggle' | 'previous' | 'next';

export type TrayLabels = {
  show: string;
  play: string;
  pause: string;
  previous: string;
  next: string;
  quit: string;
};

export type TrayStateUpdate = {
  playing: boolean;
  hasTrack: boolean;
  tooltip: string | null;
  labels: TrayLabels;
};

export type TahtiNativeTray = {
  available: () => Promise<boolean>;
  setState: (update: TrayStateUpdate) => Promise<void>;
  setCloseToTray: (enabled: boolean) => Promise<void>;
  onAction: (handler: (action: TrayAction) => void) => Promise<() => void>;
};

declare global {
  var __TAHTI_NATIVE_TRAY__: TahtiNativeTray | undefined;
}

export function getNativeTray(): TahtiNativeTray | null {
  return globalThis.__TAHTI_NATIVE_TRAY__ ?? null;
}

export function runTrayAction(action: TrayAction): void {
  const player = usePlayerStore.getState();
  if (action === 'toggle') {
    togglePlayback();
  } else if (action === 'next') {
    player.next();
  } else if (action === 'previous') {
    player.previous();
  }
}

export function trayLabels(): TrayLabels {
  return {
    show: i18n.t('settings:tray.show'),
    play: i18n.t('settings:tray.play'),
    pause: i18n.t('settings:tray.pause'),
    previous: i18n.t('settings:tray.previous'),
    next: i18n.t('settings:tray.next'),
    quit: i18n.t('settings:tray.quit'),
  };
}

export function trayState(): TrayStateUpdate {
  const { queue, currentId } = usePlayerStore.getState();
  const current = queue.find((item) => item.id === currentId);
  const tooltip = current
    ? [
        current.track.artists.map((artist) => artist.name).join(', '),
        current.track.title,
      ]
        .filter(Boolean)
        .join(' – ')
    : null;
  return {
    playing: isPlaybackActive(),
    hasTrack: Boolean(current),
    tooltip: tooltip || null,
    labels: trayLabels(),
  };
}

export async function initDesktopTray(): Promise<void> {
  const tray = getNativeTray();
  if (!tray || !(await tray.available())) {
    return;
  }
  await loadSettingsNamespace();
  const push = () => {
    void tray.setState(trayState()).catch(() => undefined);
  };
  await tray.onAction(runTrayAction);
  usePlayerStore.subscribe((next, prev) => {
    if (
      next.status !== prev.status ||
      next.currentId !== prev.currentId ||
      next.queue !== prev.queue
    ) {
      push();
    }
  });
  i18n.on('languageChanged', () => {
    void loadSettingsNamespace().then(push);
  });
  push();
  void tray.setCloseToTray(usePlaybackPrefsStore.getState().closeToTray);
  usePlaybackPrefsStore.subscribe((next, prev) => {
    if (next.closeToTray !== prev.closeToTray) {
      void tray.setCloseToTray(next.closeToTray);
    }
  });
}
