import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  setDropCookieSession,
  setPreferTokenAuth,
} from '../lib/authTokenPreference';
import type { NativeAuthStorage } from '../lib/nativeAuthStorage';
import {
  getAuthSession,
  resetAuthSessionForTests,
  startAuthSession,
} from './auth-session-client';
import { fetchAuthMe, loginRequest } from './client-auth';
import { getJson } from './client-request';

type Call = { url: string; init?: RequestInit };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function keychain(initial: string | null) {
  let value = initial;
  const storage: NativeAuthStorage & { current: () => string | null } = {
    getRefreshToken: vi.fn(async () => value),
    setRefreshToken: vi.fn(async (token: string | null) => {
      value = token;
    }),
    current: () => value,
  };
  return storage;
}

const user = {
  id: 'u1',
  email: 'artist@tahti.live',
  username: 'artist',
  displayName: 'Artist',
  tier: 'STUDIO',
};

let calls: Call[];

function stubFetch(handler: (url: string, init?: RequestInit) => Response) {
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      return handler(url, init);
    }),
  );
}

function header(call: Call | undefined, name: string): string | null {
  return new Headers(call?.init?.headers).get(name);
}

describe('auth session client', () => {
  beforeEach(() => {
    resetAuthSessionForTests();
  });

  afterEach(() => {
    resetAuthSessionForTests();
    vi.unstubAllGlobals();
    delete globalThis.__TAHTI_NATIVE_AUTH_STORAGE__;
  });

  describe('in the desktop app (keychain storage)', () => {
    it('restores the session from the keychain and sends the access token to /me', async () => {
      const storage = keychain('rfr_saved');
      globalThis.__TAHTI_NATIVE_AUTH_STORAGE__ = storage;
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({
              accessToken: 'access-1',
              expiresIn: 900,
              refreshToken: 'rfr_rotated',
            })
          : json(user),
      );

      expect(await startAuthSession()).toBe(true);
      const me = await fetchAuthMe();

      expect(me.data?.username).toBe('artist');
      expect(storage.current()).toBe('rfr_rotated');
      const refreshCall = calls.find((c) => c.url.endsWith('/token/refresh'));
      expect(JSON.parse(String(refreshCall?.init?.body))).toEqual({
        refreshToken: 'rfr_saved',
      });
      const meCall = calls.find((c) => c.url.endsWith('/api/auth/me'));
      expect(header(meCall, 'Authorization')).toBe('Bearer access-1');
    });

    it('clears a rejected refresh token and treats the visitor as signed out', async () => {
      const storage = keychain('rfr_expired');
      globalThis.__TAHTI_NATIVE_AUTH_STORAGE__ = storage;
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({ error: 'Invalid refresh token' }, 401)
          : json({ error: 'Unauthorized' }, 401),
      );

      expect(await startAuthSession()).toBe(false);
      const me = await fetchAuthMe();

      expect(me.data).toBeNull();
      expect(storage.current()).toBeNull();
      const meCall = calls.find((c) => c.url.endsWith('/api/auth/me'));
      expect(header(meCall, 'Authorization')).toBeNull();
    });

    it('asks for the refresh token in the login body and keeps it in the keychain', async () => {
      const storage = keychain(null);
      globalThis.__TAHTI_NATIVE_AUTH_STORAGE__ = storage;
      stubFetch(() =>
        json({
          user,
          accessToken: 'access-1',
          expiresIn: 900,
          refreshToken: 'rfr_login',
        }),
      );

      const result = await loginRequest('artist@tahti.live', 'pw');

      expect(result.ok).toBe(true);
      expect(JSON.parse(String(calls[0]?.init?.body))).toMatchObject({
        refreshTokenDelivery: 'body',
      });
      expect(storage.current()).toBe('rfr_login');
      expect(getAuthSession().getAccessToken()).toBe('access-1');
    });

    it('keeps the keychain token on an offline cold start and signs in after wake', async () => {
      const storage = keychain('rfr_saved');
      globalThis.__TAHTI_NATIVE_AUTH_STORAGE__ = storage;
      let online = false;
      stubFetch((url) => {
        if (url.endsWith('/api/auth/token/refresh')) {
          if (!online) {
            throw new TypeError('Failed to fetch');
          }
          return json({
            accessToken: 'access-wake',
            expiresIn: 900,
            refreshToken: 'rfr_wake',
          });
        }
        return json(user);
      });

      expect(await startAuthSession()).toBe(false);
      expect(storage.current()).toBe('rfr_saved');
      expect(getAuthSession().getAccessToken()).toBeNull();

      online = true;
      window.dispatchEvent(new Event('focus'));
      await vi.waitFor(() =>
        expect(getAuthSession().getAccessToken()).toBe('access-wake'),
      );
      expect(storage.current()).toBe('rfr_wake');
    });
  });

  describe('in the browser (HttpOnly cookie)', () => {
    it('does not ask for the refresh token in the login body', async () => {
      stubFetch(() => json({ user, accessToken: 'access-1', expiresIn: 900 }));

      await loginRequest('artist@tahti.live', 'pw');

      expect(JSON.parse(String(calls[0]?.init?.body))).not.toHaveProperty(
        'refreshTokenDelivery',
      );
    });

    it('does not call the refresh endpoint on start', async () => {
      stubFetch(() => json(user));
      expect(await startAuthSession()).toBe(false);
      expect(calls).toHaveLength(0);
    });
  });

  describe('with the token-preferred flag on', () => {
    beforeEach(() => {
      setPreferTokenAuth(true);
    });

    afterEach(() => {
      setPreferTokenAuth(null);
    });

    it('trades the refresh cookie for an access token on start and sends /me with the bearer only', async () => {
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({ accessToken: 'access-1', expiresIn: 900 })
          : json(user),
      );

      expect(await startAuthSession()).toBe(true);
      const me = await fetchAuthMe();

      expect(me.data?.username).toBe('artist');
      const meCall = calls.find((c) => c.url.endsWith('/api/auth/me'));
      expect(header(meCall, 'Authorization')).toBe('Bearer access-1');
      expect(meCall?.init?.credentials).toBe('omit');
    });

    it('falls back to the cookie session when there is no refresh cookie', async () => {
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({ error: 'No refresh token' }, 401)
          : json(user),
      );

      expect(await startAuthSession()).toBe(false);
      const me = await fetchAuthMe();

      expect(me.data?.username).toBe('artist');
      const meCall = calls.find((c) => c.url.endsWith('/api/auth/me'));
      expect(header(meCall, 'Authorization')).toBeNull();
      expect(meCall?.init?.credentials).toBe('include');
    });

    it('retries /me with the cookie when the bearer token is rejected', async () => {
      stubFetch((url, init) => {
        if (url.endsWith('/api/auth/token/refresh')) {
          return json({ accessToken: 'access-1', expiresIn: 900 });
        }
        return init?.credentials === 'omit'
          ? json({ error: 'Unauthorized' }, 401)
          : json(user);
      });

      await startAuthSession();
      const me = await fetchAuthMe();

      expect(me.data?.username).toBe('artist');
      const meCalls = calls.filter((c) => c.url.endsWith('/api/auth/me'));
      expect(meCalls.map((c) => c.init?.credentials)).toEqual([
        'omit',
        'include',
      ]);
      expect(header(meCalls[1], 'Authorization')).toBeNull();
    });
  });
  describe('with the cookie session dropped', () => {
    beforeEach(() => {
      setPreferTokenAuth(true);
      setDropCookieSession(true);
    });

    afterEach(() => {
      setPreferTokenAuth(null);
      setDropCookieSession(null);
    });

    it('does not retry /me with the cookie when the bearer token is rejected', async () => {
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({ accessToken: 'access-1', expiresIn: 900 })
          : json({ error: 'Unauthorized' }, 401),
      );

      await startAuthSession();
      const me = await fetchAuthMe();

      expect(me.data).toBeNull();
      const meCalls = calls.filter((c) => c.url.endsWith('/api/auth/me'));
      expect(meCalls).toHaveLength(1);
      expect(meCalls[0]?.init?.credentials).toBe('omit');
    });

    it('signs a legacy cookie-only visitor out without asking /me', async () => {
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({ error: 'No refresh token' }, 401)
          : json(user),
      );

      expect(await startAuthSession()).toBe(false);
      const me = await fetchAuthMe();

      expect(me.data).toBeNull();
      expect(calls.some((c) => c.url.endsWith('/api/auth/me'))).toBe(false);
    });

    it('sends API calls without cookies and does not retry them with one', async () => {
      stubFetch((url) =>
        url.endsWith('/api/auth/token/refresh')
          ? json({ accessToken: 'access-1', expiresIn: 900 })
          : json({ error: 'Unauthorized' }, 401),
      );

      await startAuthSession();
      await expect(getJson('/api/me/library')).rejects.toThrow();

      const apiCalls = calls.filter((c) => c.url.endsWith('/api/me/library'));
      expect(apiCalls.length).toBeGreaterThan(0);
      for (const call of apiCalls) {
        expect(call.init?.credentials).toBe('omit');
      }
    });

    it('keeps login and refresh on credentials so the refresh cookie is set', async () => {
      stubFetch(() => json({ user, accessToken: 'access-1', expiresIn: 900 }));

      await loginRequest('artist@tahti.live', 'pw');

      expect(calls[0]?.init?.credentials).toBe('include');
    });
  });
});
