import { describe, expect, it } from 'vitest';

import { isAnonymousRouteAllowed } from './anonymousRoutes';

describe('isAnonymousRouteAllowed', () => {
  it.each([
    '/',
    '/t/abc',
    '/u/liis-kask',
    '/channel/tahti-selects',
    '/c/demo-collection',
    '/radio/station/radio-helsinki',
    '/settings/themes',
    '/governance',
    '/events/evt-1',
  ])('keeps %s open as before', (path) => {
    expect(isAnonymousRouteAllowed(path)).toBe(true);
  });

  it.each([
    '/search',
    '/newsletter/confirmed',
    '/newsletter/unsubscribed',
    '/newsletter/unsubscribe/some-token',
    '/subscribe/liis-kask',
    '/schedule',
    '/more',
    '/admin/map',
    '/groups',
    '/groups/trance-mixes',
    '/library',
    '/library/favorites',
    '/library/playlists',
    '/library/history',
    '/library/following',
    '/library/files',
    '/favorites',
  ])('lets a visitor open %s without a sign-in dialog', (path) => {
    expect(isAnonymousRouteAllowed(path)).toBe(true);
  });

  it.each([
    '/messages',
    '/feed',
    '/library/sounds',
    '/admin',
    '/governance/members',
    '/governance/motions/1',
    '/searching',
    '/subscriptions',
  ])('still asks for sign-in on %s', (path) => {
    expect(isAnonymousRouteAllowed(path)).toBe(false);
  });
});
