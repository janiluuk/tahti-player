import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
import type { FetchMeta } from './client';
import { apiBase } from './http';
import { failMeta, isStudioMock } from './mode';
import { requestJson } from './request-json';

export const DEFAULT_SOCIAL_TEMPLATE =
  'New release: {release} by {artist} — {smart_link}';

export type SocialPlatformStatus = {
  connected: boolean;
  accountLabel: string | null;
  onReleasePublished: boolean;
  onChannelLive: boolean;
  postTemplate: string;
};

export type SocialAutoPostSettings = {
  mastodon: SocialPlatformStatus;
  bluesky: SocialPlatformStatus;
  twitter: SocialPlatformStatus & { configured: boolean };
  instagram: SocialPlatformStatus & { configured: boolean };
};

export type SocialAutoPostPlatform = 'mastodon' | 'bluesky';

export type SocialOAuthPlatform = 'twitter' | 'instagram';

export type SocialTriggerSettings = {
  onReleasePublished?: boolean;
  onChannelLive?: boolean;
  postTemplate?: string;
};

export type MastodonConnectInput = SocialTriggerSettings & {
  instanceUrl: string;
  accessToken?: string;
};

export type BlueskyConnectInput = SocialTriggerSettings & {
  handle: string;
  appPassword?: string;
};

function disconnected(): SocialPlatformStatus {
  return {
    connected: false,
    accountLabel: null,
    onReleasePublished: false,
    onChannelLive: false,
    postTemplate: DEFAULT_SOCIAL_TEMPLATE,
  };
}

let mockSettings: SocialAutoPostSettings = {
  mastodon: disconnected(),
  bluesky: disconnected(),
  twitter: { ...disconnected(), configured: false },
  instagram: { ...disconnected(), configured: false },
};

function cloneMock(): SocialAutoPostSettings {
  return JSON.parse(JSON.stringify(mockSettings)) as SocialAutoPostSettings;
}

type Result =
  { ok: true; data: SocialAutoPostSettings } | { ok: false; error: string };

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export async function fetchSocialAutoPost(): Promise<{
  data: SocialAutoPostSettings | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: cloneMock(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } =
      await requestJson<SocialAutoPostSettings>('/api/me/social');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

function applyMock(
  platform: SocialAutoPostPlatform,
  accountLabel: string,
  input: SocialTriggerSettings,
): SocialAutoPostSettings {
  const current = mockSettings[platform];
  mockSettings = {
    ...mockSettings,
    [platform]: {
      connected: true,
      accountLabel,
      onReleasePublished:
        input.onReleasePublished ?? current.onReleasePublished,
      onChannelLive: input.onChannelLive ?? current.onChannelLive,
      postTemplate: input.postTemplate ?? current.postTemplate,
    },
  };
  return cloneMock();
}

export async function saveMastodon(
  input: MastodonConnectInput,
): Promise<Result> {
  if (isStudioMock()) {
    if (!mockSettings.mastodon.connected && !input.accessToken) {
      return {
        ok: false,
        error: i18n.t('web:accountStringsBatch39.accessTokenRequired'),
      };
    }
    return {
      ok: true,
      data: applyMock('mastodon', input.instanceUrl.replace(/\/+$/, ''), input),
    };
  }
  try {
    const { data } = await requestJson<SocialAutoPostSettings>(
      '/api/me/social/mastodon',
      { method: 'PUT', body: JSON.stringify(input) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: errorMessage(err, i18n.t('web:batch55.couldNotConnectMastodon')),
    };
  }
}

export async function saveBluesky(input: BlueskyConnectInput): Promise<Result> {
  if (isStudioMock()) {
    if (!mockSettings.bluesky.connected && !input.appPassword) {
      return {
        ok: false,
        error: i18n.t('web:accountStringsBatch39.appPasswordRequired'),
      };
    }
    return { ok: true, data: applyMock('bluesky', input.handle, input) };
  }
  try {
    const { data } = await requestJson<SocialAutoPostSettings>(
      '/api/me/social/bluesky',
      { method: 'PUT', body: JSON.stringify(input) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: errorMessage(err, webT()('apiErrors.couldNotConnectBluesky')),
    };
  }
}

export function socialOAuthStartUrl(platform: SocialOAuthPlatform): string {
  return `${apiBase()}/api/me/social/${platform}/oauth/start`;
}

export async function patchSocialOAuth(
  platform: SocialOAuthPlatform,
  input: SocialTriggerSettings,
): Promise<Result> {
  if (isStudioMock()) {
    const current = mockSettings[platform];
    if (!current.connected) {
      return { ok: false, error: webT()('apiErrors.connectFirst') };
    }
    mockSettings = {
      ...mockSettings,
      [platform]: {
        ...current,
        onReleasePublished:
          input.onReleasePublished ?? current.onReleasePublished,
        onChannelLive: input.onChannelLive ?? current.onChannelLive,
        postTemplate: input.postTemplate ?? current.postTemplate,
      },
    };
    return { ok: true, data: cloneMock() };
  }
  try {
    const { data } = await requestJson<SocialAutoPostSettings>(
      `/api/me/social/${platform}`,
      { method: 'PATCH', body: JSON.stringify(input) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: errorMessage(
        err,
        i18n.t('web:accountStringsBatch39.couldNotSaveSettings'),
      ),
    };
  }
}

export async function disconnectSocial(
  platform: SocialAutoPostPlatform | SocialOAuthPlatform,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    mockSettings = {
      ...mockSettings,
      [platform]:
        platform === 'twitter' || platform === 'instagram'
          ? { ...disconnected(), configured: mockSettings[platform].configured }
          : disconnected(),
    };
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/social/${platform}`, { method: 'DELETE' });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: errorMessage(
        err,
        i18n.t('web:accountStringsBatch39.couldNotDisconnect'),
      ),
    };
  }
}

export type SocialPostPlatform =
  'MASTODON' | 'BLUESKY' | 'TWITTER' | 'INSTAGRAM';

export type SocialPostLog = {
  id: string;
  platform: SocialPostPlatform;
  trigger: string;
  state: 'PENDING' | 'SENT' | 'FAILED';
  message: string;
  externalId: string | null;
  error: string | null;
  createdAt: string;
  sentAt: string | null;
};

let mockPosts: SocialPostLog[] = [];

export async function fetchSocialPosts(): Promise<{
  data: SocialPostLog[] | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockPosts.map((post) => ({ ...post })),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<SocialPostLog[]>('/api/me/social/posts');
    return { data: Array.isArray(data) ? data : [], meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function postToSocial(
  platform: SocialPostPlatform,
  message: string,
): Promise<{ ok: true; post: SocialPostLog } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const post: SocialPostLog = {
      id: `mock-social-post-${Date.now()}`,
      platform,
      trigger: 'manual',
      state: 'PENDING',
      message,
      externalId: null,
      error: null,
      createdAt: new Date().toISOString(),
      sentAt: null,
    };
    mockPosts = [post, ...mockPosts].slice(0, 20);
    return { ok: true, post };
  }
  try {
    const { data } = await requestJson<SocialPostLog>('/api/me/social/post', {
      method: 'POST',
      body: JSON.stringify({ platform, message }),
    });
    return { ok: true, post: data };
  } catch (err) {
    return {
      ok: false,
      error: errorMessage(err, webT()('apiErrors.couldNotQueueThePost')),
    };
  }
}
