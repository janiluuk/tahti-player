import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getAuthSession,
  resetAuthSessionForTests,
} from './auth-session-client';
import { requestJson } from './request-json';

describe('requestJson', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetAuthSessionForTests();
  });

  it('sends the access token, so bookings load when the cookie has lapsed or on desktop', async () => {
    await getAuthSession().setFromLogin({
      accessToken: 'tok-1',
      expiresIn: 600,
    });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json([{ id: 'b1' }]));
    const { data } = await requestJson<{ id: string }[]>(
      '/api/me/radio-slot-bookings?from=a&to=b',
    );
    expect(data).toEqual([{ id: 'b1' }]);
    const init = fetchSpy.mock.calls[0]![1]!;
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-1');
    expect(new Headers(init.headers).get('Accept')).toBe('application/json');
    expect(init.credentials).toBe('include');
  });
});
