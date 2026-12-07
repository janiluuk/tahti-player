import { describe, expect, it } from 'vitest';

import type { TahtiNotification } from '../api/notifications';
import {
  notificationCoverSeed,
  notificationShowsCover,
} from './notificationCover';

function note(extra: Partial<TahtiNotification> = {}): TahtiNotification {
  return {
    id: 'n1',
    type: 'NEW_FOLLOWER',
    actor: null,
    title: 'Title',
    body: null,
    url: null,
    readAt: null,
    sticky: false,
    createdAt: '2026-12-07T00:00:00.000Z',
    ...extra,
  };
}

describe('notificationShowsCover', () => {
  it('shows for track types even without imageUrl', () => {
    expect(notificationShowsCover(note({ type: 'NEW_TRACK' }))).toBe(true);
    expect(notificationShowsCover(note({ type: 'NEW_LIKE' }))).toBe(true);
    expect(notificationShowsCover(note({ type: 'NEW_RELEASE' }))).toBe(true);
  });

  it('shows when imageUrl is set on any type', () => {
    expect(
      notificationShowsCover(
        note({ type: 'NEW_FOLLOWER', imageUrl: 'https://cdn.example/c.jpg' }),
      ),
    ).toBe(true);
  });

  it('hides ordinary social notices without an image', () => {
    expect(notificationShowsCover(note({ type: 'NEW_FOLLOWER' }))).toBe(false);
    expect(notificationShowsCover(note({ type: 'POLICY' }))).toBe(false);
  });
});

describe('notificationCoverSeed', () => {
  it('prefers track / release / studio sound ids from the url', () => {
    expect(notificationCoverSeed(note({ id: 'n1', url: '/t/sound-abc' }))).toBe(
      'sound-abc',
    );
    expect(
      notificationCoverSeed(note({ id: 'n1', url: '/r/polar-static' })),
    ).toBe('polar-static');
    expect(
      notificationCoverSeed(
        note({ id: 'n1', url: '/studio/sounds/snd-9?tab=edit' }),
      ),
    ).toBe('snd-9');
  });

  it('falls back to the notification id', () => {
    expect(notificationCoverSeed(note({ id: 'fallback-id', url: null }))).toBe(
      'fallback-id',
    );
  });
});
