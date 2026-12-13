/**
 * Mutable in-memory state for VITE_FORCE_MOCK demos.
 * Keeps auth, follows, subscriptions, Connect, and OAuth connections
 * consistent across API modules for one browser session.
 */

import { mockChannel, mockDirectory } from './mock';
import { recordMockFanSub } from './mock-commerce-ledger';
import type {
  AuthUser,
  FanSubscriptionRow,
  FollowListUser,
  PurchaseRow,
} from './types';

export type MockConnectStatus = {
  stripeConfigured: boolean;
  accountId: string | null;
  chargesEnabled: boolean;
  detailsSubmitted: boolean;
  paymentsReady: boolean;
};

export type MockOauthId =
  | 'bandcamp'
  | 'soundcloud'
  | 'google-drive'
  | 'mixcloud'
  | 'spotify'
  | 'musicbrainz';

let sessionUser: AuthUser | null = null;

let followingState: Map<string, FollowListUser> | null = null;

function following(): Map<string, FollowListUser> {
  followingState ??= new Map<string, FollowListUser>(
    mockDirectory()
      .items.slice(0, 2)
      .map((c) => [
        c.slug,
        {
          username: c.slug,
          displayName: c.displayName,
          avatarUrl: c.avatarUrl,
        },
      ]),
  );
  return followingState;
}

let subscriptions: FanSubscriptionRow[] = [
  {
    id: 'mock-sub-1',
    tierName: 'Supporter',
    amountCents: 500,
    state: 'ACTIVE',
    currentPeriodEnd: new Date(Date.now() + 86400000 * 20).toISOString(),
    artist: {
      username: 'northern-lights',
      displayName: 'Northern Lights',
    },
  },
];

const purchases: PurchaseRow[] = [
  {
    id: 'mock-purchase-1',
    tierName: 'Digital download',
    amountCents: 300,
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    artist: {
      username: 'midnight-cartography',
      displayName: 'Midnight Cartography',
    },
    tracks: [{ id: 'mock-track-1', title: 'Nightfall Over Helsinki' }],
  },
];

let connectStatus: MockConnectStatus = {
  stripeConfigured: true,
  accountId: null,
  chargesEnabled: false,
  detailsSubmitted: false,
  paymentsReady: false,
};

/** OAuth integrations start disconnected so Connect is exercisable. */
const oauthConnected = new Map<MockOauthId, boolean>([
  ['bandcamp', false],
  ['soundcloud', true],
  ['google-drive', false],
  ['mixcloud', false],
  ['spotify', false],
  ['musicbrainz', false],
]);

let emptyListenPlaylists = false;

export function setMockEmptyListenPlaylists(empty: boolean): void {
  emptyListenPlaylists = empty;
}

export function isMockEmptyListenPlaylists(): boolean {
  return emptyListenPlaylists;
}

export function getMockSessionUser(): AuthUser | null {
  return sessionUser;
}

export function setMockSessionUser(user: AuthUser | null): void {
  sessionUser = user;
}

export function clearMockSessionUser(): void {
  sessionUser = null;
}

export function listMockFollowing(): FollowListUser[] {
  return Array.from(following().values());
}

export function mockFollow(username: string): void {
  const channel = mockChannel(username);
  following().set(username, {
    username: channel.user.username,
    displayName: channel.user.displayName,
    avatarUrl: channel.user.avatarUrl,
  });
}

export function mockUnfollow(username: string): void {
  following().delete(username);
}

export function clearMockFollowing(): void {
  following().clear();
}

export function replaceMockFollowing(users: FollowListUser[]): void {
  following().clear();
  for (const user of users) {
    following().set(user.username, { ...user });
  }
}

let followListFails = false;

export function setMockFollowListFails(value: boolean): void {
  followListFails = value;
}

export function mockFollowListFails(): boolean {
  return followListFails;
}

export function listMockSubscriptions(): FanSubscriptionRow[] {
  return subscriptions.map((s) => ({ ...s, artist: { ...s.artist } }));
}

export function listMockPurchases(): PurchaseRow[] {
  return purchases.map((p) => ({
    ...p,
    artist: { ...p.artist },
    tracks: p.tracks.map((t) => ({ ...t })),
  }));
}

/** Matches the real POST /api/me/subscriptions/:id/cancel: marks
 * canceledAt, access lasts until currentPeriodEnd — doesn't remove or
 * flip state immediately. */
export function mockCancelSubscription(id: string): FanSubscriptionRow | null {
  const row = subscriptions.find((s) => s.id === id);
  if (!row) {
    return null;
  }
  row.canceledAt = new Date().toISOString();
  row.state = 'CANCELED';
  return { ...row, artist: { ...row.artist } };
}

export function mockActivateSubscription(
  username: string,
  tierId: string,
): FanSubscriptionRow {
  const channel = mockChannel(username);
  const tierName =
    tierId === 'tier-2' ? 'Patron' : tierId === 'tier-1' ? 'Supporter' : tierId;
  const amountCents = tierId === 'tier-2' ? 1500 : 500;
  const row: FanSubscriptionRow = {
    id: `mock-sub-${username}-${tierId}`,
    tierName,
    amountCents,
    state: 'ACTIVE',
    currentPeriodEnd: new Date(Date.now() + 86400000 * 30).toISOString(),
    artist: {
      username: channel.user.username,
      displayName: channel.user.displayName,
    },
  };
  subscriptions = [
    ...subscriptions.filter((s) => s.artist.username !== username),
    row,
  ];
  const fan = sessionUser;
  recordMockFanSub({
    fanUsername: fan?.username ?? 'pending',
    fanDisplayName: fan?.displayName ?? fan?.username ?? 'pending',
    artistUsername: channel.user.username,
    tierName,
    amountCents,
  });
  return row;
}

/** Appends a track purchase to the buyer's own mock Purchases list — separate
 * from `recordMockTrackPurchase` (mock-commerce-ledger.ts), which tracks the
 * artist-side order feed and access-gating ownership. Both need updating on
 * a mock checkout since they back two different UIs (buyer's `/settings/account`
 * Purchases tab vs. artist's `/studio/audience` order list). */
export function mockRecordPurchase(input: {
  artistUsername: string;
  tierName: string;
  amountCents: number;
  trackId: string;
  trackTitle: string;
}): PurchaseRow {
  const channel = mockChannel(input.artistUsername);
  const row: PurchaseRow = {
    id: `mock-purchase-${input.artistUsername}-${input.trackId}`,
    tierName: input.tierName,
    amountCents: input.amountCents,
    createdAt: new Date().toISOString(),
    artist: {
      username: channel.user.username,
      displayName: channel.user.displayName,
    },
    tracks: [{ id: input.trackId, title: input.trackTitle }],
  };
  purchases.push(row);
  return row;
}

export function getMockConnectStatus(): MockConnectStatus {
  return { ...connectStatus };
}

export function mockCompleteConnectOnboard(): MockConnectStatus {
  connectStatus = {
    stripeConfigured: true,
    accountId: 'acct_mock_demo',
    chargesEnabled: true,
    detailsSubmitted: true,
    paymentsReady: true,
  };
  return getMockConnectStatus();
}

export function isMockOauthConnected(id: MockOauthId): boolean {
  return oauthConnected.get(id) ?? false;
}

export function setMockOauthConnected(
  id: MockOauthId,
  connected: boolean,
): void {
  oauthConnected.set(id, connected);
}

/** Emails that sign in as a plain listener in mock mode: registered, with no
 * channel, no membership and no Studio or Admin role. */
export function isMockListenerEmail(email: string): boolean {
  return /^listener([+.][^@]*)?@/i.test(email.trim());
}

/** Build a demo user for a mock sign-in. `listener@…` gets a plain listener
 * account; any other address gets a studio-ready artist whose channel slug
 * matches the username. */
/** The mock Google/Facebook sign-in (`oauth.*@…`) is an account without a
 * password, so the "Set a password" state can be tried in the mock app. */
export function isMockSocialOnlyEmail(email: string): boolean {
  return email.toLowerCase().startsWith('oauth.');
}

export function buildMockLoginUser(
  email: string,
  overrides?: Partial<AuthUser>,
): AuthUser {
  const mockAdmin = import.meta.env.VITE_MOCK_ADMIN === '1';
  const username =
    email
      .split('@')[0]
      ?.replace(/\+.*$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '') || 'demo';
  const user: AuthUser = {
    id: `mock-${email}`,
    email,
    username,
    displayName: username === 'demo' ? 'Demo Artist' : username,
    role: mockAdmin ? 'BOARD' : 'ARTIST',
    roles: mockAdmin ? ['BOARD', 'ARTIST'] : ['ARTIST'],
    tier: 'ARTIST',
    avatarUrl: null,
    isMember: true,
    isBoard: mockAdmin,
    channel: {
      slug: username,
      state: 'OFFLINE',
      goneLiveAt: null,
      customDomain: null,
      customDomainVerified: false,
      ingest: 'disconnected',
      reconnectDeadline: null,
    },
    ...(isMockListenerEmail(email)
      ? {
          displayName: 'Demo Listener',
          role: 'LISTENER' as const,
          roles: ['LISTENER' as const],
          tier: 'FREE',
          isMember: false,
          isBoard: false,
          channel: null,
        }
      : {}),
    ...(isMockSocialOnlyEmail(email) ? { hasPassword: false } : {}),
    ...overrides,
  };
  // Seeded/demo accounts skip the "Finish your profile?" toast — they are
  // already "set up" for testing (same key OnboardingView uses).
  try {
    localStorage.setItem(`tahti-web-onboarded:${user.id}`, '1');
  } catch {
    // ignore
  }
  return user;
}
