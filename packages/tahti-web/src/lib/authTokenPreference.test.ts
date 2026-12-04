import { afterEach, describe, expect, it, vi } from 'vitest';

import { preferTokenAuth, setPreferTokenAuth } from './authTokenPreference';

describe('preferTokenAuth', () => {
  afterEach(() => {
    setPreferTokenAuth(null);
    vi.unstubAllEnvs();
  });

  it('is off by default', () => {
    expect(preferTokenAuth()).toBe(false);
  });

  it('follows the build flag', () => {
    vi.stubEnv('VITE_AUTH_PREFER_TOKENS', '1');
    expect(preferTokenAuth()).toBe(true);
  });

  it('lets the local override win over the build flag', () => {
    vi.stubEnv('VITE_AUTH_PREFER_TOKENS', '1');
    setPreferTokenAuth(false);
    expect(preferTokenAuth()).toBe(false);
    setPreferTokenAuth(null);
    expect(preferTokenAuth()).toBe(true);
    vi.stubEnv('VITE_AUTH_PREFER_TOKENS', '');
    setPreferTokenAuth(true);
    expect(preferTokenAuth()).toBe(true);
  });
});
