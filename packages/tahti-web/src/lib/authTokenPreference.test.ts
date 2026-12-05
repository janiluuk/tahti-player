import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  dropCookieSession,
  preferTokenAuth,
  setDropCookieSession,
  setPreferTokenAuth,
} from './authTokenPreference';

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

describe('dropCookieSession', () => {
  afterEach(() => {
    setPreferTokenAuth(null);
    setDropCookieSession(null);
    vi.unstubAllEnvs();
  });

  it('is off by default', () => {
    expect(dropCookieSession()).toBe(false);
  });

  it('does nothing unless tokens are preferred', () => {
    vi.stubEnv('VITE_AUTH_DROP_COOKIE_SESSION', '1');
    expect(dropCookieSession()).toBe(false);
    setDropCookieSession(true);
    expect(dropCookieSession()).toBe(false);
  });

  it('follows the build flag once tokens are preferred', () => {
    vi.stubEnv('VITE_AUTH_PREFER_TOKENS', '1');
    vi.stubEnv('VITE_AUTH_DROP_COOKIE_SESSION', '1');
    expect(dropCookieSession()).toBe(true);
  });

  it('lets the local override win over the build flag', () => {
    vi.stubEnv('VITE_AUTH_PREFER_TOKENS', '1');
    vi.stubEnv('VITE_AUTH_DROP_COOKIE_SESSION', '1');
    setDropCookieSession(false);
    expect(dropCookieSession()).toBe(false);
    setDropCookieSession(null);
    expect(dropCookieSession()).toBe(true);
    vi.stubEnv('VITE_AUTH_DROP_COOKIE_SESSION', '');
    setDropCookieSession(true);
    expect(dropCookieSession()).toBe(true);
  });
});
