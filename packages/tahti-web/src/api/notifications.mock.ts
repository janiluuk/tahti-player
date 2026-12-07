import type { TahtiNotification } from './notifications';

export const MOCK_STICKY_NOTIFICATION_ID = 'notification-mock-sticky-policy';

export function buildMockNotifications(
  includeInboxExtras: boolean,
  dismissed: Set<string>,
): TahtiNotification[] {
  const items: TahtiNotification[] = [];
  const sticky: TahtiNotification = {
    id: MOCK_STICKY_NOTIFICATION_ID,
    type: 'POLICY',
    actor: null,
    title: 'Review the updated community guidelines',
    body: 'Acknowledge once you have read the summary — it stays out of the way after that.',
    url: '/help/community',
    readAt: null,
    sticky: true,
    createdAt: new Date(Date.now() - 86400_000).toISOString(),
  };
  if (!dismissed.has(sticky.id)) {
    items.push(sticky);
  }
  if (!includeInboxExtras) {
    return items;
  }
  const extras: TahtiNotification[] = [
    {
      id: 'notification-mock-1',
      type: 'NEW_FOLLOWER',
      actor: {
        username: 'midnight-cartography',
        displayName: 'Midnight Cartography',
        avatarUrl: null,
      },
      title: 'New fan',
      body: 'Midnight Cartography started following your channel.',
      url: '/u/midnight-cartography',
      readAt: null,
      sticky: false,
      createdAt: new Date(Date.now() - 15 * 60_000).toISOString(),
    },
    {
      id: 'notification-mock-2',
      type: 'NEW_EVENT',
      actor: null,
      title: 'Your event is coming up',
      body: 'Album release show starts tomorrow at 18:00.',
      url: '/studio/schedule?show=events',
      readAt: null,
      sticky: false,
      createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    },
    {
      id: 'notification-mock-event-tag',
      type: 'EVENT_TAGGED',
      actor: null,
      title: 'Kaiku Collective tagged you on an event',
      body: 'Kaiku Collective night · Vanha Kutomo, Turku, Finland',
      url: '/studio/schedule?show=events&tab=invites',
      readAt: null,
      sticky: false,
      createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    },
    {
      id: 'notification-mock-group-request',
      type: 'GROUP_JOIN_REQUESTED',
      actor: { username: 'needle', displayName: 'Needle', avatarUrl: null },
      title: 'New request to join your group',
      body: 'Someone asked to join Trance Mixes and DJ Sets.',
      url: '/studio/groups/trance-mixes',
      readAt: null,
      sticky: false,
      createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    },
    {
      id: 'notification-mock-party',
      type: 'LISTENING_PARTY_SCHEDULED',
      actor: {
        username: 'northern-lights',
        displayName: 'Northern Lights',
        avatarUrl: null,
      },
      title: 'Northern Lights scheduled a listening party',
      body: '"Polar Static" · in two days',
      url: '/party/lp-mock-scheduled',
      readAt: null,
      sticky: false,
      createdAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
      imageUrl: '/mock/northern-lights/cover-polar-static.svg',
    },
    {
      id: 'notification-mock-new-track',
      type: 'NEW_TRACK',
      actor: {
        username: 'northern-lights',
        displayName: 'Northern Lights',
        avatarUrl: null,
      },
      title: 'Northern Lights published a track',
      body: 'First Light',
      url: '/t/mock-first-light',
      readAt: null,
      sticky: false,
      createdAt: new Date(Date.now() - 6 * 3600_000).toISOString(),
      imageUrl: '/mock/northern-lights/cover-first-light.svg',
    },
    {
      id: 'notification-mock-like',
      type: 'NEW_LIKE',
      actor: {
        username: 'midnight-cartography',
        displayName: 'Midnight Cartography',
        avatarUrl: null,
      },
      title: 'Midnight Cartography loved your track',
      body: 'Aurora Drift',
      url: '/t/mock-aurora-drift',
      readAt: '2026-12-06T12:00:00.000Z',
      sticky: false,
      createdAt: new Date(Date.now() - 8 * 3600_000).toISOString(),
      imageUrl: null,
    },
  ];
  for (const item of extras) {
    if (!dismissed.has(item.id)) {
      items.push(item);
    }
  }
  return items;
}
