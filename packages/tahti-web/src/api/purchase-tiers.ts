import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
/**
 * One-time purchase tiers (mock + live API client).
 */

import type { FetchMeta } from './client';
import {
  listMockCommerceTrackOrders,
  mockUserOwnsPurchaseTier,
  recordMockTrackPurchase,
} from './lazy-mock/mock-commerce-ledger';
import {
  getMockSessionUser,
  mockRecordPurchase,
} from './lazy-mock/mock-session';
import { patchMockUploadedSound } from './lazy-mock/mock-uploads';
import { mockSoundStore } from './lazy-mock/studio__studio-mock';
import {
  allowMockFallback,
  apiErrorMeta,
  isStudioMock,
  mockFallbackMeta,
} from './mode';
import { requestJson } from './request-json';
import {
  applySavedMockSoundAccess,
  setMockSoundPurchaseAccess,
} from './studio';

export type PurchaseTierRow = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  priceOptional: boolean;
  active: boolean;
  position: number;
};

type StoredTiers = {
  artistUsername: string;
  tiers: PurchaseTierRow[];
};

const TIERS_KEY = 'tahti-mock-purchase-tiers';
let memoryTiers: StoredTiers[] = [];

function readAllTiers(): StoredTiers[] {
  if (typeof localStorage === 'undefined') {
    return memoryTiers.map((row) => ({
      artistUsername: row.artistUsername,
      tiers: [...row.tiers],
    }));
  }
  try {
    const raw = localStorage.getItem(TIERS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as StoredTiers[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllTiers(rows: StoredTiers[]): void {
  memoryTiers = rows.map((row) => ({
    artistUsername: row.artistUsername,
    tiers: [...row.tiers],
  }));
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(TIERS_KEY, JSON.stringify(rows));
  }
}

function artistKey(): string {
  return getMockSessionUser()?.username ?? 'demo';
}

export async function fetchMyPurchaseTiers(): Promise<{
  data: PurchaseTierRow[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    const row = readAllTiers().find((e) => e.artistUsername === artistKey());
    return {
      data: row?.tiers ?? [],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<PurchaseTierRow[]>(
      '/api/me/purchase-tiers',
    );
    return { data: Array.isArray(data) ? data : [], meta: { source: 'api' } };
  } catch (err) {
    if (allowMockFallback()) {
      return { data: [], meta: mockFallbackMeta(err) };
    }
    return { data: [], meta: apiErrorMeta(err) };
  }
}

export async function createPurchaseTier(input: {
  name: string;
  priceCents: number;
  description?: string;
  priceOptional?: boolean;
}): Promise<
  { ok: true; data: PurchaseTierRow } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    const username = artistKey();
    const all = readAllTiers();
    const existing = all.find((e) => e.artistUsername === username);
    const tier: PurchaseTierRow = {
      id: `purchase-tier-${Date.now()}`,
      name: input.name,
      description: input.description ?? null,
      priceCents: input.priceCents,
      priceOptional: input.priceOptional ?? false,
      active: true,
      position: existing?.tiers.length ?? 0,
    };
    if (existing) {
      existing.tiers = [...existing.tiers, tier];
    } else {
      all.push({ artistUsername: username, tiers: [tier] });
    }
    writeAllTiers(all);
    return { ok: true, data: tier };
  }
  try {
    const { data } = await requestJson<PurchaseTierRow>(
      '/api/me/purchase-tiers',
      {
        method: 'POST',
        body: JSON.stringify({
          name: input.name,
          priceCents: input.priceCents,
          description: input.description,
          priceOptional: input.priceOptional ?? false,
        }),
      },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotCreatePurchaseTier'),
    };
  }
}

export type SoundAccessMode = 'FREE' | 'SUBSCRIBERS_ONLY' | 'PURCHASE';

/** Who can play a track: anyone, any active fan subscriber, or buyers of
 * one purchase tier. Matches the real `PATCH /api/me/sound/:id/access`
 * contract, where `purchaseTierId` only counts for PURCHASE. */
export type SoundAccess = {
  accessMode: SoundAccessMode;
  purchaseTierId: string | null;
};

export async function setSoundAccess(
  soundId: string,
  access: SoundAccess,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const accessMode =
    access.accessMode === 'PURCHASE' && !access.purchaseTierId
      ? 'FREE'
      : access.accessMode;
  const purchaseTierId =
    accessMode === 'PURCHASE' ? access.purchaseTierId : null;
  if (isStudioMock()) {
    // Two disconnected mock stores back this one sound: mockSoundStore
    // (studio.ts, read by the Studio editor) and the mock-uploads.ts store
    // (read by the public track-detail page) — keep both in sync, same as
    // patchStudioSound already does for its overlapping fields.
    setMockSoundPurchaseAccess(soundId, accessMode, purchaseTierId);
    patchMockUploadedSound(soundId, { accessMode, purchaseTierId });
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/sound/${encodeURIComponent(soundId)}/access`, {
      method: 'PATCH',
      body: JSON.stringify(
        purchaseTierId ? { accessMode, purchaseTierId } : { accessMode },
      ),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotSetTrackAccess'),
    };
  }
}

export async function checkoutPurchaseTier(
  username: string,
  tierId: string,
  opts?: { amountCents?: number; trackTitle?: string; trackId?: string },
): Promise<
  | { ok: true; activated: true }
  | { ok: true; checkoutUrl: string }
  | { ok: false; error: string }
> {
  if (isStudioMock()) {
    const user = getMockSessionUser();
    if (!user) {
      return { ok: false, error: i18n.t('web:batch53.logInToBuy') };
    }
    const artistTiers = readAllTiers().find(
      (e) => e.artistUsername === username,
    );
    const tier = artistTiers?.tiers.find((row) => row.id === tierId);
    if (!tier || !tier.active) {
      return { ok: false, error: i18n.t('web:batch53.tierNotFound') };
    }
    const amountCents = opts?.amountCents ?? tier.priceCents;
    const title = opts?.trackTitle ?? tier.name;
    recordMockTrackPurchase({
      fanUsername: user.username,
      fanDisplayName: user.displayName,
      artistUsername: username,
      title,
      amountCents,
      tierId,
    });
    mockRecordPurchase({
      artistUsername: username,
      tierName: tier.name,
      amountCents,
      trackId: opts?.trackId ?? tierId,
      trackTitle: title,
    });
    return { ok: true, activated: true };
  }
  try {
    const { data, status } = await requestJson<{
      activated?: boolean;
      checkoutUrl?: string;
    }>(
      `/api/v1/u/${encodeURIComponent(username)}/purchase-tiers/${encodeURIComponent(tierId)}/checkout`,
      {
        method: 'POST',
        body: JSON.stringify(
          opts?.amountCents !== undefined
            ? { amountCents: opts.amountCents }
            : {},
        ),
      },
    );
    if (status === 201 || data.activated) {
      return { ok: true, activated: true };
    }
    if (data.checkoutUrl) {
      return { ok: true, checkoutUrl: data.checkoutUrl };
    }
    return { ok: false, error: webT()('apiErrors.unexpectedCheckoutResponse') };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch54.checkoutFailed'),
    };
  }
}

export async function setPurchaseTierActive(
  id: string,
  active: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const username = artistKey();
    const all = readAllTiers();
    const row = all.find((e) => e.artistUsername === username);
    if (row) {
      row.tiers = row.tiers.map((t) => (t.id === id ? { ...t, active } : t));
      writeAllTiers(all);
    }
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/purchase-tiers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.updateFailed'),
    };
  }
}

export function mockOwnsPurchaseTier(tierId: string): boolean {
  const user = getMockSessionUser();
  if (!user) {
    return false;
  }
  return mockUserOwnsPurchaseTier(user.username, tierId);
}

/** Adds the given tiers to an artist's mock store unless a tier with the
 * same id is already there, and returns the artist's active tiers. Lets
 * other mock surfaces (listening parties) sell through the real mock
 * checkout path. */
export function ensureMockPurchaseTiers(
  artistUsername: string,
  seed: PurchaseTierRow[],
): PurchaseTierRow[] {
  const all = readAllTiers();
  let row = all.find((e) => e.artistUsername === artistUsername);
  if (!row) {
    row = { artistUsername, tiers: [] };
    all.push(row);
  }
  const known = new Set(row.tiers.map((tier) => tier.id));
  const missing = seed.filter((tier) => !known.has(tier.id));
  if (missing.length > 0) {
    row.tiers = [...row.tiers, ...missing];
    writeAllTiers(all);
  }
  return row.tiers.filter((tier) => tier.active);
}

export function findMockPurchaseTier(
  artistUsername: string,
  tierId: string,
): PurchaseTierRow | null {
  return (
    readAllTiers()
      .find((e) => e.artistUsername === artistUsername)
      ?.tiers.find((tier) => tier.id === tierId) ?? null
  );
}

export type PurchaseOrderRow = {
  id: string;
  amountCents: number;
  createdAt: string;
  tier: { id: string; name: string };
  buyer: { username: string; displayName: string; avatarUrl: string | null };
};

export async function fetchMyPurchaseOrders(): Promise<{
  data: PurchaseOrderRow[] | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    const artist = artistKey();
    return {
      data: listMockCommerceTrackOrders()
        .filter((order) => order.artistUsername === artist)
        .map((order) => ({
          id: order.id,
          amountCents: order.amountCents,
          createdAt: order.createdAt,
          tier: { id: order.id, name: order.title },
          buyer: {
            username: order.fanUsername,
            displayName: order.fanDisplayName,
            avatarUrl: null,
          },
        }))
        .reverse(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<PurchaseOrderRow[]>(
      '/api/me/purchase-tiers/orders',
    );
    return { data: Array.isArray(data) ? data : [], meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: apiErrorMeta(err) };
  }
}

const STORE_ENABLED_KEY = 'tahti-mock-store-enabled';

function readStoreEnabled(): Record<string, boolean> {
  if (typeof localStorage === 'undefined') {
    return {};
  }
  try {
    const raw = localStorage.getItem(STORE_ENABLED_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoreEnabled(username: string, storeEnabled: boolean): void {
  const flags = readStoreEnabled();
  flags[username] = storeEnabled;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORE_ENABLED_KEY, JSON.stringify(flags));
  }
}

export function readMockStorefront(username: string): {
  storeEnabled: boolean;
  tiers: PublicStoreTier[];
  items: { id: string; title: string; tierId: string }[];
} {
  applySavedMockSoundAccess();
  const storeEnabled = readStoreEnabled()[username] === true;
  const tiers = (
    readAllTiers().find((entry) => entry.artistUsername === username)?.tiers ??
    []
  )
    .filter((tier) => tier.active)
    .map((tier) => ({
      id: tier.id,
      name: tier.name,
      description: tier.description,
      priceCents: tier.priceCents,
      priceOptional: tier.priceOptional,
    }));
  const tierIds = new Set(tiers.map((tier) => tier.id));
  const items = storeEnabled
    ? mockSoundStore.flatMap((sound) =>
        sound.accessMode === 'PURCHASE' &&
        sound.purchaseTierId &&
        tierIds.has(sound.purchaseTierId)
          ? [
              {
                id: sound.id,
                title: sound.title,
                tierId: sound.purchaseTierId,
              },
            ]
          : [],
      )
    : [];
  return { storeEnabled, tiers: storeEnabled ? tiers : [], items };
}

export async function fetchStoreSettings(): Promise<
  { ok: true; storeEnabled: boolean } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    return {
      ok: true,
      storeEnabled: readStoreEnabled()[artistKey()] === true,
    };
  }
  try {
    const { data } = await requestJson<{ storeEnabled: boolean }>(
      '/api/me/store-settings',
    );
    return { ok: true, storeEnabled: data.storeEnabled === true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotLoadStore'),
    };
  }
}

export async function setStoreEnabled(
  storeEnabled: boolean,
): Promise<{ ok: true; storeEnabled: boolean } | { ok: false; error: string }> {
  if (isStudioMock()) {
    writeStoreEnabled(artistKey(), storeEnabled);
    return { ok: true, storeEnabled };
  }
  try {
    const { data } = await requestJson<{ storeEnabled: boolean }>(
      '/api/me/store-settings',
      { method: 'PATCH', body: JSON.stringify({ storeEnabled }) },
    );
    return { ok: true, storeEnabled: data.storeEnabled === true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotUpdateStore'),
    };
  }
}

export type PublicStoreTier = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  priceOptional: boolean;
};

export type ProfileStore = {
  purchaseTiers?: PublicStoreTier[];
  storePaymentsReady?: boolean;
};
