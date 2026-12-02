import { describe, expect, it } from 'vitest';

import {
  landingAfterSignIn,
  markInteractiveSignIn,
  needsTrackCount,
  takeInteractiveSignIn,
} from './firstRunLanding';

describe('landingAfterSignIn', () => {
  it('sends an artist without tracks from Listen to Studio', () => {
    expect(
      landingAfterSignIn({ isArtist: true, hasTracks: false, pathname: '/' }),
    ).toBe('/studio');
    expect(
      landingAfterSignIn({ isArtist: true, hasTracks: true, pathname: '/' }),
    ).toBeNull();
    expect(
      landingAfterSignIn({ isArtist: true, hasTracks: null, pathname: '/' }),
    ).toBeNull();
  });

  it('leaves signed-out pages: artists to Studio, listeners to Listen', () => {
    expect(
      landingAfterSignIn({
        isArtist: true,
        hasTracks: null,
        pathname: '/verify',
      }),
    ).toBe('/studio');
    expect(
      landingAfterSignIn({
        isArtist: false,
        hasTracks: null,
        pathname: '/join',
      }),
    ).toBe('/');
  });

  it('keeps a sign-in on any other page there', () => {
    expect(
      landingAfterSignIn({
        isArtist: true,
        hasTracks: false,
        pathname: '/governance',
      }),
    ).toBeNull();
    expect(needsTrackCount('/governance', true)).toBe(false);
    expect(needsTrackCount('/', false)).toBe(false);
    expect(needsTrackCount('/', true)).toBe(true);
  });
});

describe('interactive sign-in flag', () => {
  it('is taken once', () => {
    markInteractiveSignIn();
    expect(takeInteractiveSignIn()).toBe(true);
    expect(takeInteractiveSignIn()).toBe(false);
  });
});
