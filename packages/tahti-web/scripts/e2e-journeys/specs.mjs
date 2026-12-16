import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEB_DIR = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const E2E_DIR = join(WEB_DIR, 'e2e');

/**
 * Specs the `e2e-journeys` workflow runs against the mock bundle, as globs over
 * `e2e/` (only `*` is special, and only inside a file name). New journeys go
 * in a `use-cases-*` file.
 */
export const JOURNEY_SPEC_GLOBS = [
  'roles-*.spec.ts',
  'use-cases-*.spec.ts',
  'routes-*.spec.ts',
  'view-before-edit.spec.ts',
  'batch-fixes*.spec.ts',
  'nav-chrome.spec.ts',
  'layout-stability.spec.ts',
  'listen-covers-loaded.spec.ts',
  'studio-release-detail-chrome.spec.ts',
  'library-*.spec.ts',
  'viewport-studio-sounds.spec.ts',
  'a11y-play-controls.spec.ts',
  'a11y-axe-*.spec.ts',
  'event-calendar.spec.ts',
  'cutover-vital.spec.ts',
  'real-user-journeys.spec.ts',
  'plugin-store.spec.ts',
  'radio-cover.spec.ts',
  'channel-designer-elements.spec.ts',
  'channel-designer-artist-look.spec.ts',
  'channel-clips.spec.ts',
  'fullscreen-player-minimize.spec.ts',
  'mastering.spec.ts',
  'stash-and-subscriber-access.spec.ts',
  'listings-news.spec.ts',
  'channel-designer-parity.spec.ts',
  'listener-purchase-flow.spec.ts',
  'fan-sub-and-track-purchase.spec.ts',
  'new-artist-first-track.spec.ts',
  'artist-site-chrome.spec.ts',
  'phone-*.spec.ts',
  'studio-dashboard-contrast.spec.ts',
  'narrow-desktop-overflow.spec.ts',
  'top-nav-keep-playing.spec.ts',
  'cycle-listen-radio-studio.spec.ts',
  'player-bar-event-navigation.spec.ts',
];

/**
 * Specs deliberately kept out of the CI journeys, each with the reason
 * (e.g. it needs the real backend). Everything else under `e2e/` must match a
 * glob above; `split.test.mjs` enforces it.
 */
export const MANUAL_SPECS = {};

export function matchesGlob(fileName, glob) {
  const pattern = glob
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('[^/]*');
  return new RegExp(`^${pattern}$`).test(fileName);
}

export function listSpecFiles(dir = E2E_DIR) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.spec.ts'))
    .sort();
}

/** Spec file names (relative to `e2e/`) the CI journeys run. */
export function journeySpecFiles(dir = E2E_DIR) {
  return listSpecFiles(dir).filter((name) =>
    JOURNEY_SPEC_GLOBS.some((glob) => matchesGlob(name, glob)),
  );
}
