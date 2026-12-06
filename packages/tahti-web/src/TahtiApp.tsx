import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import {
  loadMotionFeatures,
  MediaArtworkDefaultProvider,
  MediaArtworkRenditionProvider,
  MotionProvider,
} from '@tahti-player/ui';

import { AppErrorBoundary } from './components/AppErrorBoundary';
import { WebUiLabelsProvider } from './components/WebUiLabelsProvider';
import { startClientLogEvents } from './lib/clientLogEvents';
import { installClientLogCapture, logClientEvent } from './lib/clientLogs';
import { installCsrfHeader } from './lib/csrfHeader';
import { dropStaleStorage } from './lib/dropStaleStorage';
import { mediaArtworkRendition } from './lib/imageRenditions';
import { defaultArtworkUrl } from './lib/placeholderArt';
import { startLocalPlayCounting } from './lib/playCounting';
import { startPlayerPrefsPersistence } from './lib/playerPrefsPersistence';
import {
  restorePersistedQueue,
  startQueuePersistence,
} from './lib/queuePersistence';
import { startTruncatedTextTitles } from './lib/truncatedTextTitles';
import { useThemeStore } from './plugins/themes';
import { router } from './router';
import { usePlayerStore } from './stores/playerStore';

void loadMotionFeatures();

export function TahtiApp() {
  return (
    <AppErrorBoundary>
      <MotionProvider>
        <MediaArtworkDefaultProvider value={defaultArtworkUrl}>
          <MediaArtworkRenditionProvider value={mediaArtworkRendition}>
            <WebUiLabelsProvider>
              <RouterProvider router={router} />
            </WebUiLabelsProvider>
          </MediaArtworkRenditionProvider>
        </MediaArtworkDefaultProvider>
      </MotionProvider>
    </AppErrorBoundary>
  );
}

export async function mountTahtiApp(rootElement: HTMLElement) {
  installCsrfHeader();
  installClientLogCapture();
  logClientEvent('info', 'app', `Tahti web ${__APP_VERSION__} starting`);
  await useThemeStore.persist.rehydrate();
  useThemeStore.getState().init();
  if (restorePersistedQueue()) {
    const { queue } = usePlayerStore.getState();
    logClientEvent('info', 'queue', `Restored ${queue.length} items from disk`);
  }
  startQueuePersistence();
  startPlayerPrefsPersistence();
  startClientLogEvents();
  startLocalPlayCounting();
  startTruncatedTextTitles();
  dropStaleStorage();
  createRoot(rootElement).render(
    <StrictMode>
      <TahtiApp />
    </StrictMode>,
  );
}
