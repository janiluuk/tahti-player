import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  beginOAuth,
  currentReturnTo,
  readOAuthReturn,
  takePendingOAuth,
} from './oauthReturn';

describe('oauthReturn', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('readOAuthReturn', () => {
    it('returns null when no oauth params are present', () => {
      expect(readOAuthReturn('')).toBeNull();
      expect(readOAuthReturn('?foo=bar')).toBeNull();
      expect(readOAuthReturn('?oauth=other')).toBeNull();
    });

    it('parses oauth=ok and preserves remaining query params', () => {
      expect(readOAuthReturn('?oauth=ok&tab=radio')).toEqual({
        kind: 'ok',
        search: '?tab=radio',
      });
      expect(readOAuthReturn('oauth=ok')).toEqual({
        kind: 'ok',
        search: '',
      });
    });

    it('parses oauth=totp with challengeId and strips both params', () => {
      expect(
        readOAuthReturn('?oauth=totp&challengeId=ch-42&from=home'),
      ).toEqual({
        kind: 'totp',
        challengeId: 'ch-42',
        search: '?from=home',
      });
    });

    it('returns failed error when oauth=totp lacks challengeId', () => {
      expect(readOAuthReturn('?oauth=totp')).toEqual({
        kind: 'error',
        code: 'failed',
        search: '',
      });
    });

    it('parses oauth_error and normalizes unknown codes to failed', () => {
      expect(readOAuthReturn('?oauth_error=cancelled&next=/studio')).toEqual({
        kind: 'error',
        code: 'cancelled',
        search: '?next=%2Fstudio',
      });
      expect(readOAuthReturn('?oauth_error=mystery')).toEqual({
        kind: 'error',
        code: 'failed',
        search: '',
      });
    });
  });

  describe('takePendingOAuth', () => {
    it('returns null when empty, invalid JSON, or unknown provider', () => {
      expect(takePendingOAuth()).toBeNull();

      sessionStorage.setItem('tahti-oauth-pending', '{bad json');
      expect(takePendingOAuth()).toBeNull();

      sessionStorage.setItem(
        'tahti-oauth-pending',
        JSON.stringify({ provider: 'unknown', link: true }),
      );
      expect(takePendingOAuth()).toBeNull();
    });

    it('reads once and clears the stored pending provider', () => {
      sessionStorage.setItem(
        'tahti-oauth-pending',
        JSON.stringify({ provider: 'google', link: true }),
      );
      expect(takePendingOAuth()).toEqual({ provider: 'google', link: true });
      expect(takePendingOAuth()).toBeNull();
    });
  });

  describe('beginOAuth', () => {
    it('stores pending provider and navigates to oauth start url', () => {
      const assign = vi.fn();
      vi.spyOn(window, 'location', 'get').mockReturnValue({
        ...window.location,
        assign,
      });

      beginOAuth('google', { returnTo: '/studio', link: true });
      expect(takePendingOAuth()).toEqual({ provider: 'google', link: true });
      expect(assign).toHaveBeenCalledTimes(1);
      expect(assign.mock.calls[0]?.[0]).toContain('google');
    });
  });

  describe('currentReturnTo', () => {
    it('strips oauth return params from the current location', () => {
      vi.spyOn(window, 'location', 'get').mockReturnValue({
        ...window.location,
        pathname: '/settings',
        search: '?oauth=ok&tab=account',
      });
      expect(currentReturnTo()).toBe('/settings?tab=account');
    });

    it('keeps search intact when no oauth params exist', () => {
      vi.spyOn(window, 'location', 'get').mockReturnValue({
        ...window.location,
        pathname: '/discover',
        search: '?q=ambient',
      });
      expect(currentReturnTo()).toBe('/discover?q=ambient');
    });
  });
});
