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
