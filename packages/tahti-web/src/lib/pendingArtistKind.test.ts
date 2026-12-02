import { beforeEach, describe, expect, it } from 'vitest';

import { persistListenerSignup, takeListenerSignup } from './pendingArtistKind';

const KEY = 'tahti.signedUpAsListener';

describe('listener signup flag', () => {
  beforeEach(() => localStorage.clear());

  it('is taken once by the account that registered', () => {
    persistListenerSignup({
      email: 'Kuuntelija@Example.com',
      username: 'kuuntelija',
    });

    expect(takeListenerSignup({ username: 'Kuuntelija' })).toBe(true);
    expect(takeListenerSignup({ username: 'kuuntelija' })).toBe(false);
  });

  it('matches on email when the username differs', () => {
    persistListenerSignup({ email: 'kuuntelija@example.com', username: 'k' });

    expect(
      takeListenerSignup({
        email: 'KUUNTELIJA@example.com',
        username: 'other',
      }),
    ).toBe(true);
  });

  it('stays for its owner when another account signs in first', () => {
    persistListenerSignup({
      email: 'kuuntelija@example.com',
      username: 'kuuntelija',
    });

    expect(takeListenerSignup({ email: '', username: 'artisti' })).toBe(false);
    expect(localStorage.getItem(KEY)).not.toBeNull();
    expect(takeListenerSignup({ username: 'kuuntelija' })).toBe(true);
  });

  it('drops an untied flag from older builds without applying it', () => {
    localStorage.setItem(KEY, '1');

    expect(takeListenerSignup({ username: 'anyone' })).toBe(false);
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
