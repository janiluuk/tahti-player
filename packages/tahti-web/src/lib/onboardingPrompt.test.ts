import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  deferOnboardingPrompt,
  hasDeferredOnboardingPrompt,
  hasSeenOnboarding,
  markOnboardingSeen,
} from './onboardingPrompt';

describe('onboardingPrompt', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tracks seen and deferred flags per user', () => {
    expect(hasSeenOnboarding('u1')).toBe(false);
    expect(hasDeferredOnboardingPrompt('u1')).toBe(false);

    deferOnboardingPrompt('u1');
    expect(hasDeferredOnboardingPrompt('u1')).toBe(true);
    expect(hasSeenOnboarding('u1')).toBe(false);
    expect(hasDeferredOnboardingPrompt('u2')).toBe(false);

    markOnboardingSeen('u2');
    expect(hasSeenOnboarding('u2')).toBe(true);
    expect(hasDeferredOnboardingPrompt('u2')).toBe(true);
  });

  it('handles storage errors gracefully', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => markOnboardingSeen('u1')).not.toThrow();
    expect(() => deferOnboardingPrompt('u1')).not.toThrow();
    expect(hasSeenOnboarding('u1')).toBe(true);
    expect(hasDeferredOnboardingPrompt('u1')).toBe(false);
  });
});
