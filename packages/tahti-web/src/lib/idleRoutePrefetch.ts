import { useAuthStore } from '../stores/authStore';
import { prefersLightNetwork } from './networkHints';

const IDLE_TIMEOUT_MS = 5000;
const IDLE_FALLBACK_DELAY_MS = 3000;

let idlePrefetchScheduled = false;

/** Warms the views a visitor most often opens next. Studio Home only for
 * signed-in visitors: a guest gets the sign-in gate, not the Studio. */
export function prefetchCommonRoutes(): void {
  if (prefersLightNetwork()) {
    return;
  }
  if (useAuthStore.getState().user) {
    void import('../views/studio/StudioHomeView');
  }
  void import('../views/LibraryView');
  void import('../views/RadioView');
  void import('../components/AuthDialog');
}

export function scheduleIdleRoutePrefetch(): () => void {
  if (idlePrefetchScheduled || typeof window === 'undefined') {
    return () => undefined;
  }
  idlePrefetchScheduled = true;
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(prefetchCommonRoutes, {
      timeout: IDLE_TIMEOUT_MS,
    });
    return () => {
      window.cancelIdleCallback(handle);
      idlePrefetchScheduled = false;
    };
  }
  const handle = window.setTimeout(
    prefetchCommonRoutes,
    IDLE_FALLBACK_DELAY_MS,
  );
  return () => {
    window.clearTimeout(handle);
    idlePrefetchScheduled = false;
  };
}
