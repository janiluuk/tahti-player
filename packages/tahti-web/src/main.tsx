import '@tahti-player/tailwind-config';
import '@tahti-player/themes';
import '@tahti-player/ui';
import './styles.css';

import { loadMockFixtures } from './api/lazy-mock';
import { applySubdomainEntry } from './lib/channelSubdomain';
import { registerServiceWorker } from './lib/registerServiceWorker';

applySubdomainEntry(window);

const el = document.getElementById('root');
if (!el) {
  throw new Error('#root missing');
}

// Mock fixtures load only when fallback can run (see api/mode.ts). These
// conditions fold to false in production builds, so the mock layer stays out
// of the first-paint bundle. Studio preview loads them on demand instead.
if (
  import.meta.env.VITE_FORCE_MOCK === '1' ||
  import.meta.env.VITE_ALLOW_MOCK_FALLBACK === '1' ||
  (import.meta.env.VITE_ALLOW_MOCK_FALLBACK !== '0' &&
    import.meta.env.DEV === true)
) {
  await loadMockFixtures();
}

const [{ mountTahtiApp }] = await Promise.all([
  import('./TahtiApp'),
  import('./stores/languageStore').then((module) =>
    module.applyStoredLanguage(),
  ),
]);
void mountTahtiApp(el);
registerServiceWorker(window, import.meta.env.MODE);

// Both conditions are build-time constants, so production builds drop the
// hooks module entirely.
if (import.meta.env.DEV || import.meta.env.MODE === 'e2e-mock') {
  void import('./e2e/testHooks').then((module) =>
    module.installE2eHooks(window),
  );
}
