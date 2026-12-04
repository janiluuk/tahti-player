import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  currentCsrfToken,
  installCsrfHeader,
  isTahtiApiUrl,
  resetCsrfTokenForTests,
} from './csrfHeader';

function clearCookie() {
  document.cookie =
    'tahti_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}

function fakeWindow(response = new Response('{}')) {
  const fetch = vi.fn(async () => response);
  const target = { fetch } as unknown as typeof globalThis;
  installCsrfHeader(target);
  return { target, fetch };
}

const sentHeaders = (fetch: ReturnType<typeof vi.fn>, call = 0) =>
  new Headers((fetch.mock.calls[call]![1] as RequestInit | undefined)?.headers);

describe('installCsrfHeader', () => {
  beforeEach(() => {
    resetCsrfTokenForTests();
    clearCookie();
  });
  afterEach(() => clearCookie());

  it('sends nothing extra while the API hands out no token', async () => {
    const { target, fetch } = fakeWindow();
    await target.fetch('/tahti-api/api/me/profile', { method: 'PATCH' });
    expect(fetch.mock.calls[0]![1]).toEqual({ method: 'PATCH' });
  });

  it('adds the cookie token to API writes only', async () => {
    document.cookie = 'tahti_csrf=tok-1; path=/';
    const { target, fetch } = fakeWindow();

    await target.fetch('/tahti-api/api/me/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(sentHeaders(fetch, 0).get('X-CSRF-Token')).toBe('tok-1');
    expect(sentHeaders(fetch, 0).get('Content-Type')).toBe('application/json');

    await target.fetch('/tahti-api/api/me/profile');
    expect(fetch.mock.calls[1]![1]).toBeUndefined();

    await target.fetch('https://minio.example/bucket/key?sig=1', {
      method: 'PUT',
    });
    expect(sentHeaders(fetch, 2).has('X-CSRF-Token')).toBe(false);
  });

  it('remembers the token from an API response header for cross-origin clients', async () => {
    const { target, fetch } = fakeWindow(
      new Response('{}', { headers: { 'X-CSRF-Token': 'tok-header' } }),
    );
    await target.fetch('/tahti-api/api/auth/me');
    expect(currentCsrfToken()).toBe('tok-header');

    await target.fetch('/tahti-api/api/auth/logout', { method: 'POST' });
    expect(sentHeaders(fetch, 1).get('X-CSRF-Token')).toBe('tok-header');
  });

  it('ignores a token header from a non-API response', async () => {
    const { target } = fakeWindow(
      new Response('{}', { headers: { 'X-CSRF-Token': 'evil' } }),
    );
    await target.fetch('https://elsewhere.example/x');
    expect(currentCsrfToken()).toBeNull();
  });

  it('never sends a token on safe methods or to other origins', async () => {
    document.cookie = 'tahti_csrf=tok-1; path=/';
    const { target, fetch } = fakeWindow();
    for (const method of ['GET', 'HEAD', 'OPTIONS']) {
      await target.fetch('/tahti-api/api/me/profile', { method });
      expect(
        sentHeaders(fetch, fetch.mock.calls.length - 1).has('X-CSRF-Token'),
      ).toBe(false);
    }
    await target.fetch('https://api.tahti.live.evil.example/api/x', {
      method: 'POST',
    });
    expect(sentHeaders(fetch, 3).has('X-CSRF-Token')).toBe(false);
  });

  it('keeps a token the caller already set', async () => {
    document.cookie = 'tahti_csrf=tok-1; path=/';
    const { target, fetch } = fakeWindow();
    await target.fetch('/tahti-api/api/x', {
      method: 'POST',
      headers: { 'X-CSRF-Token': 'caller' },
    });
    expect(sentHeaders(fetch).get('X-CSRF-Token')).toBe('caller');
  });

  it('prefers the cookie over a token remembered from a response', async () => {
    const { target, fetch } = fakeWindow(
      new Response('{}', { headers: { 'X-CSRF-Token': 'tok-header' } }),
    );
    await target.fetch('/tahti-api/api/auth/me');
    document.cookie = 'tahti_csrf=tok-cookie; path=/';
    await target.fetch('/tahti-api/api/x', { method: 'POST' });
    expect(sentHeaders(fetch, 1).get('X-CSRF-Token')).toBe('tok-cookie');
  });

  it('ignores a malformed cookie value', () => {
    document.cookie = 'tahti_csrf=%E0%A4%A; path=/';
    expect(currentCsrfToken()).toBeNull();
  });

  it('forgets the remembered token when the session ends with a 401', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('{}', { headers: { 'X-CSRF-Token': 'tok-header' } }),
      )
      .mockResolvedValueOnce(new Response('{}', { status: 401 }));
    const target = { fetch } as unknown as typeof globalThis;
    installCsrfHeader(target);
    await target.fetch('/tahti-api/api/auth/me');
    expect(currentCsrfToken()).toBe('tok-header');
    await target.fetch('/tahti-api/api/auth/me');
    expect(currentCsrfToken()).toBeNull();
  });

  it('replays a write once with the fresh token after csrf_failed', async () => {
    document.cookie = 'tahti_csrf=stale; path=/';
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'csrf_failed' }), {
          status: 403,
          headers: { 'X-CSRF-Token': 'fresh' },
        }),
      )
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    const target = { fetch } as unknown as typeof globalThis;
    installCsrfHeader(target);

    const response = await target.fetch('/tahti-api/api/x', {
      method: 'POST',
      body: '{}',
    });

    expect(response.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(sentHeaders(fetch, 0).get('X-CSRF-Token')).toBe('stale');
    expect(sentHeaders(fetch, 1).get('X-CSRF-Token')).toBe('fresh');
  });

  it('does not replay other 403s, safe requests or a second csrf_failed', async () => {
    const forbidden = (code: string) =>
      new Response(JSON.stringify({ code }), {
        status: 403,
        headers: { 'X-CSRF-Token': 'fresh' },
      });
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(forbidden('forbidden'))
      .mockResolvedValueOnce(forbidden('csrf_failed'))
      .mockResolvedValueOnce(forbidden('csrf_failed'));
    const target = { fetch } as unknown as typeof globalThis;
    installCsrfHeader(target);

    await target.fetch('/tahti-api/api/x', { method: 'POST' });
    expect(fetch).toHaveBeenCalledTimes(1);

    const second = await target.fetch('/tahti-api/api/x', { method: 'POST' });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(second.status).toBe(403);

    await target.fetch('/tahti-api/api/x');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not replay a streamed body', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: 'csrf_failed' }), {
        status: 403,
        headers: { 'X-CSRF-Token': 'fresh' },
      }),
    );
    const target = { fetch } as unknown as typeof globalThis;
    installCsrfHeader(target);
    await target.fetch('/tahti-api/api/x', {
      method: 'POST',
      body: new ReadableStream(),
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('wraps only once', () => {
    const { target } = fakeWindow();
    const wrapped = target.fetch;
    installCsrfHeader(target);
    expect(target.fetch).toBe(wrapped);
  });
});

describe('isTahtiApiUrl', () => {
  it('matches the same-origin proxy and the configured API origin', () => {
    expect(isTahtiApiUrl('/tahti-api/api/x', '/tahti-api')).toBe(true);
    expect(isTahtiApiUrl('/api/x', '/tahti-api')).toBe(true);
    expect(isTahtiApiUrl('/assets/x.js', '/tahti-api')).toBe(false);
    expect(
      isTahtiApiUrl('https://api.tahti.live/api/x', 'https://api.tahti.live'),
    ).toBe(true);
    expect(
      isTahtiApiUrl(
        'https://api.tahti.live.evil.example/api/x',
        'https://api.tahti.live',
      ),
    ).toBe(false);
  });
});
