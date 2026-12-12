import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listenerFingerprint } from './listenerFingerprint';

describe('listenerFingerprint', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates, persists, and reuses a fingerprint in localStorage', () => {
    const first = listenerFingerprint();
    expect(first).toMatch(/^fp_[a-z0-9]+_\d+$/);
    expect(window.localStorage.getItem('tahti_listener_fp')).toBe(first);
    expect(listenerFingerprint()).toBe(first);
  });

  it('returns an existing stored fingerprint', () => {
    window.localStorage.setItem('tahti_listener_fp', 'fp_existing_123');
    expect(listenerFingerprint()).toBe('fp_existing_123');
  });

  it('falls back to an anonymous fingerprint when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(listenerFingerprint()).toMatch(/^fp_anon_\d+$/);
  });
});
