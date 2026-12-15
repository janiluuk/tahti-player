import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  registerServiceWorker,
  shouldRegisterServiceWorker,
} from './registerServiceWorker';

function host(
  overrides: { secure?: boolean; sw?: boolean; loaded?: boolean } = {},
) {
  const register = vi.fn(() => Promise.resolve());
  const listeners: Array<() => void> = [];
  return {
    register,
    load: () => listeners.forEach((listener) => listener()),
    value: {
      isSecureContext: overrides.secure ?? true,
      document: {
        readyState: (overrides.loaded
          ? 'complete'
          : 'loading') as DocumentReadyState,
      },
      navigator: overrides.sw === false ? {} : { serviceWorker: { register } },
      addEventListener: (_type: 'load', listener: () => void) => {
        listeners.push(listener);
      },
    },
  };
}

describe('registerServiceWorker', () => {
  afterEach(() => {
    delete globalThis.__TAHTI_NATIVE_CAPABILITIES__;
  });

  it('registers /sw.js after load in a secure production page', () => {
    const page = host();
    registerServiceWorker(page.value, 'production');
    expect(page.register).not.toHaveBeenCalled();
    page.load();
    expect(page.register).toHaveBeenCalledWith('/sw.js');
  });

  it('registers right away when the page has already loaded', () => {
    const page = host({ loaded: true });
    registerServiceWorker(page.value, 'production');
    expect(page.register).toHaveBeenCalledWith('/sw.js');
  });

  it('stays off in development, on plain http, without support and in the desktop app', () => {
    expect(shouldRegisterServiceWorker(host().value, 'development')).toBe(
      false,
    );
    expect(shouldRegisterServiceWorker(host().value, 'e2e-mock')).toBe(false);
    expect(
      shouldRegisterServiceWorker(host({ secure: false }).value, 'production'),
    ).toBe(false);
    expect(
      shouldRegisterServiceWorker(host({ sw: false }).value, 'production'),
    ).toBe(false);
    globalThis.__TAHTI_NATIVE_CAPABILITIES__ = { localLibrary: true };
    expect(shouldRegisterServiceWorker(host().value, 'production')).toBe(false);
  });
});
