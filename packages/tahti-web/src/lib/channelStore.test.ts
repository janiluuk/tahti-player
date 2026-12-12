import { beforeEach, describe, expect, it, vi } from 'vitest';

import { isForceMock } from '../api/mode';
import { readMockStorefront } from '../api/purchase-tiers';
import type { PublicProfile } from '../api/types';
import { resolveStorefront } from './channelStore';

vi.mock('../api/mode', () => ({
  isForceMock: vi.fn(() => false),
}));

vi.mock('../api/purchase-tiers', () => ({
  readMockStorefront: vi.fn(),
}));

function makeProfile(overrides: Partial<PublicProfile> = {}): PublicProfile {
  return {
    artist: {
      username: 'nordic-dj',
      displayName: 'Nordic DJ',
    },
    purchaseTiers: [
      { id: 'tier-1', name: 'Digital', priceCents: 500, currency: 'EUR' },
    ],
    storePaymentsReady: true,
    tracks: [
      {
        id: 't1',
        title: 'Paid Track',
        accessMode: 'PURCHASE',
        purchaseTierId: 'tier-1',
      },
      {
        id: 't2',
        title: 'Free Track',
        accessMode: 'PUBLIC',
        purchaseTierId: null,
      },
      {
        id: 't3',
        title: 'Purchase Without Tier',
        accessMode: 'PURCHASE',
        purchaseTierId: null,
      },
    ],
    ...overrides,
  } as unknown as PublicProfile;
}

describe('resolveStorefront', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isForceMock).mockReturnValue(false);
  });

  it('extracts purchase listings and defaults paymentsReady to true', () => {
    const profile = makeProfile({ storePaymentsReady: undefined });
    const result = resolveStorefront(profile);
    expect(result).toEqual({
      tiers: profile.purchaseTiers,
      paymentsReady: true,
      items: [{ id: 't1', title: 'Paid Track', tierId: 'tier-1' }],
    });
    expect(readMockStorefront).not.toHaveBeenCalled();
  });

  it('preserves storePaymentsReady false and missing purchaseTiers', () => {
    const profile = makeProfile({
      purchaseTiers: undefined,
      storePaymentsReady: false,
      tracks: [],
    });
    expect(resolveStorefront(profile)).toEqual({
      tiers: [],
      paymentsReady: false,
      items: [],
    });
  });

  it('returns mock storefront in force-mock mode when enabled', () => {
    vi.mocked(isForceMock).mockReturnValue(true);
    vi.mocked(readMockStorefront).mockReturnValue({
      storeEnabled: true,
      tiers: [{ id: 'm1', name: 'Mock', priceCents: 900, currency: 'EUR' }],
      items: [{ id: 'mt1', title: 'Mock Track', tierId: 'm1' }],
    } as ReturnType<typeof readMockStorefront>);

    const result = resolveStorefront(makeProfile());
    expect(readMockStorefront).toHaveBeenCalledWith('nordic-dj');
    expect(result).toEqual({
      tiers: [{ id: 'm1', name: 'Mock', priceCents: 900, currency: 'EUR' }],
      paymentsReady: true,
      items: [{ id: 'mt1', title: 'Mock Track', tierId: 'm1' }],
    });
  });

  it('falls back to profile storefront in force-mock mode when mock store is disabled', () => {
    vi.mocked(isForceMock).mockReturnValue(true);
    vi.mocked(readMockStorefront).mockReturnValue({
      storeEnabled: false,
      tiers: [],
      items: [],
    } as ReturnType<typeof readMockStorefront>);

    const profile = makeProfile();
    expect(resolveStorefront(profile).items).toEqual([
      { id: 't1', title: 'Paid Track', tierId: 'tier-1' },
    ]);
  });
});
