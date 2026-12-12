import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
import {
  allowMockFallback,
  apiErrorMeta,
  isForceMock,
  mockFallbackMeta,
  type FetchMeta,
} from './mode';
import { requestJson } from './request-json';

export type DiscoWidgetScope = 'LISTENER' | 'ARTIST';

export type DiscoWidgetStoreItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  authorName: string;
  categories: string[];
  iconUrl: string | null;
  currentVersion: string;
};

export type DiscoWidgetInstallView = {
  id: string;
  widget: DiscoWidgetStoreItem;
  position: number;
  enabled: boolean;
  configJson: unknown;
  createdAt: string;
};

export type DiscoWidgetRenderItem = {
  installId: string;
  widgetSlug: string;
  name: string;
  sandboxUrl: string;
  version: string;
  position: number;
  config: unknown;
  context: unknown;
};

type ActionResult<T = void> =
  { error: null; data: T } | { error: string; data?: undefined };

function emptyMeta(err: unknown): FetchMeta {
  return allowMockFallback() ? mockFallbackMeta(err) : apiErrorMeta(err);
}

export async function fetchDiscoWidgetStore(scope: DiscoWidgetScope): Promise<{
  data: DiscoWidgetStoreItem[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: [], meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const { data } = await requestJson<{ widgets: DiscoWidgetStoreItem[] }>(
      `/api/addons/store?scope=${scope}`,
    );
    return { data: data.widgets, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: emptyMeta(err) };
  }
}

export async function fetchDiscoWidgetInstalls(
  scope: DiscoWidgetScope,
): Promise<{
  data: DiscoWidgetInstallView[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: [], meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  const path =
    scope === 'ARTIST'
      ? '/api/me/channel/addons/installs'
      : '/api/me/addons/installs';
  try {
    const { data } = await requestJson<{ installs: DiscoWidgetInstallView[] }>(
      path,
    );
    return { data: data.installs, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: emptyMeta(err) };
  }
}

export async function createDiscoWidgetInstall(
  scope: DiscoWidgetScope,
  widgetId: string,
): Promise<ActionResult<DiscoWidgetInstallView>> {
  if (isForceMock()) {
    return { error: webT()('apiErrors.discoWidgetsUnavailableMock') };
  }
  const path =
    scope === 'ARTIST'
      ? '/api/me/channel/addons/installs'
      : '/api/me/addons/installs';
  try {
    const { data } = await requestJson<DiscoWidgetInstallView>(path, {
      method: 'POST',
      body: JSON.stringify({ widgetId }),
    });
    return { error: null, data };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch55.failedToInstall'),
    };
  }
}

export async function patchDiscoWidgetInstall(
  scope: DiscoWidgetScope,
  id: string,
  patch: { enabled?: boolean; position?: number },
): Promise<ActionResult<DiscoWidgetInstallView>> {
  if (isForceMock()) {
    return { error: webT()('apiErrors.discoWidgetsUnavailableMock') };
  }
  const path =
    scope === 'ARTIST'
      ? `/api/me/channel/addons/installs/${id}`
      : `/api/me/addons/installs/${id}`;
  try {
    const { data } = await requestJson<DiscoWidgetInstallView>(path, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return { error: null, data };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : webT()('apiErrors.failedToUpdate'),
    };
  }
}

export async function removeDiscoWidgetInstall(
  scope: DiscoWidgetScope,
  id: string,
): Promise<ActionResult> {
  if (isForceMock()) {
    return { error: webT()('apiErrors.discoWidgetsUnavailableMock') };
  }
  const path =
    scope === 'ARTIST'
      ? `/api/me/channel/addons/installs/${id}`
      : `/api/me/addons/installs/${id}`;
  try {
    await requestJson<void>(path, { method: 'DELETE' });
    return { error: null, data: undefined };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : webT()('apiErrors.failedToRemove'),
    };
  }
}

export async function fetchDiscoverDiscoWidgets(): Promise<{
  data: DiscoWidgetRenderItem[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: [], meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const { data } = await requestJson<{ widgets: DiscoWidgetRenderItem[] }>(
      '/api/v1/addons/discover',
    );
    return { data: data.widgets, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: emptyMeta(err) };
  }
}

export async function fetchHomepageDiscoWidgets(): Promise<{
  data: DiscoWidgetRenderItem[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: [], meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const { data } = await requestJson<{ widgets: DiscoWidgetRenderItem[] }>(
      '/api/v1/addons/homepage',
    );
    return { data: data.widgets, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: emptyMeta(err) };
  }
}

export async function fetchChannelDiscoWidgets(slug: string): Promise<{
  data: DiscoWidgetRenderItem[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: [], meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const { data } = await requestJson<{ widgets: DiscoWidgetRenderItem[] }>(
      `/api/v1/channels/${encodeURIComponent(slug)}/addons`,
    );
    return { data: data.widgets, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: emptyMeta(err) };
  }
}
