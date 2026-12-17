import { getAuthSession } from '../api/auth-session-client';
import { fetchTrackDetail } from '../api/client';
import { getLastMockRegisterInput } from '../api/client-auth';
import { getJson } from '../api/client-request';
import {
  confirmMockVerification,
  mockVerificationPath,
} from '../api/lazy-mock/mock-mailbox';
import {
  getMockSessionUser,
  setMockEmptyListenPlaylists,
  setMockOauthConnected,
  setMockSessionUser,
  type MockOauthId,
} from '../api/lazy-mock/mock-session';
import { fetchPublicSoundDownload } from '../api/public-sound-download';
import { createPurchaseTier, setSoundAccess } from '../api/purchase-tiers';
import { fetchMeProfile } from '../api/studio-extras';
import { useThemeStore } from '../plugins/themes/store';

/**
 * App internals the Playwright journeys drive from `page.evaluate`. A built
 * bundle cannot serve `/src/*.ts`, so specs reach them through
 * `window.__tahtiE2e` instead.
 */
export const tahtiE2eHooks = {
  createPurchaseTier,
  setSoundAccess,
  fetchTrackDetail,
  fetchPublicSoundDownload,
  fetchMeProfile,
  getMockSessionUser,
  setMockSessionUser,
  verificationUrl: mockVerificationPath,
  confirmEmail: (email: string) => {
    const path = mockVerificationPath(email);
    if (!path) {
      return 'missing' as const;
    }
    const token = new URL(path, 'https://tahti.live').searchParams.get('token');
    if (!token) {
      return 'missing' as const;
    }
    return confirmMockVerification(token);
  },
  lastRegisterInput: getLastMockRegisterInput,
  setMockOauthConnected: (id: MockOauthId, connected: boolean) =>
    setMockOauthConnected(id, connected),
  setMockEmptyListenPlaylists,
  setAuthAccessToken: async (accessToken: string) => {
    await getAuthSession().setFromLogin({
      accessToken,
      expiresIn: 900,
    });
  },
  probeGetJson: async (path: string) => {
    try {
      const data = await getJson(path);
      return { ok: true as const, data };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
  setTheme: (theme: string, mode: 'light' | 'dark') => {
    useThemeStore.getState().setTheme(theme);
    useThemeStore.getState().setColorMode(mode);
  },
};

export type TahtiE2eHooks = typeof tahtiE2eHooks;

declare global {
  interface Window {
    __tahtiE2e?: TahtiE2eHooks;
  }
}

export function installE2eHooks(target: Window): void {
  target.__tahtiE2e = tahtiE2eHooks;
}
