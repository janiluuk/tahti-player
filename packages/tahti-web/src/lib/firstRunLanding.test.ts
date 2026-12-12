import { describe, expect, it } from 'vitest';

import {
  firstRunChecklist,
  isFirstRunComplete,
  landingAfterSignIn,
  markInteractiveSignIn,
  needsTrackCount,
  showFirstRunCard,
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

describe('firstRunChecklist', () => {
  it('marks profile, track and go-live from session signals', () => {
    expect(
      firstRunChecklist({
        avatarUrl: null,
        soundCount: 0,
        goneLiveAt: null,
      }),
    ).toEqual({
      hasProfile: false,
      hasFirstTrack: false,
      hasGoneLive: false,
    });
    expect(
      firstRunChecklist({
        avatarUrl: '/avatar.jpg',
        soundCount: 2,
        goneLiveAt: '2026-12-01T00:00:00Z',
      }),
    ).toEqual({
      hasProfile: true,
      hasFirstTrack: true,
      hasGoneLive: true,
    });
    expect(
      firstRunChecklist({
        avatarUrl: null,
        soundCount: 0,
        recentBroadcastCount: 1,
      }),
    ).toMatchObject({ hasGoneLive: true });
  });

  it('hides the card when profile and first track are done', () => {
    const open = firstRunChecklist({
      avatarUrl: '/a.jpg',
      soundCount: 0,
      goneLiveAt: null,
    });
    expect(isFirstRunComplete(open)).toBe(false);
    expect(showFirstRunCard(open, true)).toBe(true);
    const done = firstRunChecklist({
      avatarUrl: '/a.jpg',
      soundCount: 1,
      goneLiveAt: '2026-12-01T00:00:00Z',
    });
    expect(isFirstRunComplete(done)).toBe(true);
    expect(showFirstRunCard(done, true)).toBe(false);
    expect(showFirstRunCard(open, false)).toBe(false);
  });

  it('hides the card once profile and first track are done, live or not', () => {
    const setUp = firstRunChecklist({ avatarUrl: '/a.jpg', soundCount: 3 });
    expect(setUp.hasGoneLive).toBe(false);
    expect(showFirstRunCard(setUp, true)).toBe(false);
  });
});
