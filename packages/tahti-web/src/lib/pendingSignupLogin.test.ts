import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearPendingSignupLogin,
  persistPendingSignupLogin,
  readPendingSignupLogin,
} from './pendingSignupLogin';

describe('pendingSignupLogin', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('persists, trims email on read, and clears pending signup credentials', () => {
    expect(readPendingSignupLogin()).toBeNull();

    persistPendingSignupLogin({
      email: '  user@tahti.live ',
      password: 'secret',
    });
    expect(readPendingSignupLogin()).toEqual({
      email: 'user@tahti.live',
      password: 'secret',
    });

    clearPendingSignupLogin();
    expect(readPendingSignupLogin()).toBeNull();
  });

  it('returns null for malformed JSON or missing fields', () => {
    sessionStorage.setItem('tahti.pendingSignupLogin', '{broken');
    expect(readPendingSignupLogin()).toBeNull();

    sessionStorage.setItem(
      'tahti.pendingSignupLogin',
      JSON.stringify({ email: '   ', password: 'secret' }),
    );
    expect(readPendingSignupLogin()).toBeNull();

    sessionStorage.setItem(
      'tahti.pendingSignupLogin',
      JSON.stringify({ email: 'a@b.c', password: '' }),
    );
    expect(readPendingSignupLogin()).toBeNull();
  });

  it('swallows storage errors gracefully', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() =>
      persistPendingSignupLogin({ email: 'a@b.c', password: 'p' }),
    ).not.toThrow();
    expect(readPendingSignupLogin()).toBeNull();
    expect(() => clearPendingSignupLogin()).not.toThrow();
  });
});
