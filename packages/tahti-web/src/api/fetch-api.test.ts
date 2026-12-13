import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  setDropCookieSession,
  setPreferTokenAuth,
} from '../lib/authTokenPreference';
import {
  getAuthSession,
  resetAuthSessionForTests,
} from './auth-session-client';
import { fetchApi } from './fetch-api';
import { getJson } from './http';
import { requestJson } from './request-json';

describe('fetchApi', () => {
  beforeEach(() => {
    resetAuthSessionForTests();
    setPreferTokenAuth(null);
    setDropCookieSession(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetAuthSessionForTests();
    setPreferTokenAuth(null);
    setDropCookieSession(null);
  });

  it('sends bearer-only requests across requestJson and http.getJson when preferTokenAuth is enabled', async () => {
    setPreferTokenAuth(true);
    await getAuthSession().setFromLogin({
      accessToken: 'tok-abc',
      expiresIn: 600,
    });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => Response.json({ ok: true }));

    await requestJson('/api/me/events');
    await getJson('/api/admin/overview');

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchSpy.mock.calls) {
      expect(init?.credentials).toBe('omit');
      expect(new Headers(init?.headers).get('Authorization')).toBe(
        'Bearer tok-abc',
      );
    }
  });

  it('falls back to cookie credentials on 401 unless dropCookieSession is enabled', async () => {
    setPreferTokenAuth(true);
    await getAuthSession().setFromLogin({
      accessToken: 'tok-stale',
      expiresIn: 600,
    });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        Response.json({ error: 'unauthorized' }, { status: 401 }),
      )
      .mockResolvedValueOnce(
        Response.json({ error: 'no refresh' }, { status: 401 }),
      )
      .mockResolvedValueOnce(Response.json({ ok: true }, { status: 200 }));

    const res = await fetchApi('/api/me/events');
    expect(res.status).toBe(200);
    expect(fetchSpy.mock.calls[0]?.[1]?.credentials).toBe('omit');
    expect(fetchSpy.mock.calls[2]?.[1]?.credentials).toBe('include');
  });

  it('does not retry with cookies when dropCookieSession is enabled', async () => {
    setPreferTokenAuth(true);
    setDropCookieSession(true);
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        Response.json({ error: 'unauthorized' }, { status: 401 }),
      );

    const res = await fetchApi('/api/me/events');
    expect(res.status).toBe(401);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]?.[1]?.credentials).toBe('omit');
  });
});
