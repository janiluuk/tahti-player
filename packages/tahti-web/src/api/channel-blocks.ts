import { i18n } from '@tahti-player/i18n';

import type { DiscoWidgetRenderItem } from './disco-widgets';
import {
  allowMockFallback,
  apiErrorMeta,
  isStudioMock,
  mockFallbackMeta,
  type FetchMeta,
} from './mode';
import { requestJson } from './request-json';

export type ChannelBlockWidth = 'FULL' | 'HALF' | 'THIRD';
export type ChannelBlockType = 'LOGO' | 'ADDON';

/** `GET /api/me/channel/blocks` row. `configJson` is `{ addonInstallId }`
 * for ADDON and `{ assetId, url }` for LOGO. */
export type ChannelBlockView = {
  id: string;
  type: ChannelBlockType;
  width: ChannelBlockWidth;
  position: number;
  configJson: unknown;
};

/** `GET /api/v1/channels/:slug/blocks` row: a logo URL or an add-on to
 * frame, never raw config. Blocks whose add-on is gone are left out. */
export type PublicChannelBlock = {
  id: string;
  type: ChannelBlockType;
  width: ChannelBlockWidth;
  position: number;
  logoUrl: string | null;
  addon: DiscoWidgetRenderItem | null;
};

type ActionResult<T = void> =
  { error: null; data: T } | { error: string; data?: undefined };

const mockError = () => i18n.t('web:apiErrors.channelBlocksUnavailableMock');

function failure(err: unknown, fallback: string): { error: string } {
  return { error: err instanceof Error ? err.message : fallback };
}

export function addonInstallIdOf(block: ChannelBlockView): string | null {
  const config = block.configJson as { addonInstallId?: unknown } | null;
  return block.type === 'ADDON' && typeof config?.addonInstallId === 'string'
    ? config.addonInstallId
    : null;
}

export function logoUrlOf(block: ChannelBlockView): string | null {
  const config = block.configJson as { url?: unknown } | null;
  return block.type === 'LOGO' && typeof config?.url === 'string'
    ? config.url
    : null;
}

export async function fetchChannelBlocks(slug: string): Promise<{
  data: PublicChannelBlock[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return { data: [], meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const { data } = await requestJson<{ blocks: PublicChannelBlock[] }>(
      `/api/v1/channels/${encodeURIComponent(slug)}/blocks`,
    );
    return { data: data.blocks, meta: { source: 'api' } };
  } catch (err) {
    return {
      data: [],
      meta: allowMockFallback() ? mockFallbackMeta(err) : apiErrorMeta(err),
    };
  }
}

export async function fetchMyChannelBlocks(): Promise<
  ActionResult<ChannelBlockView[]>
> {
  if (isStudioMock()) {
    return { error: null, data: [] };
  }
  try {
    const { data } = await requestJson<{ blocks: ChannelBlockView[] }>(
      '/api/me/channel/blocks',
    );
    return { error: null, data: data.blocks };
  } catch (err) {
    return failure(err, i18n.t('web:batch54.couldNotLoadLayout'));
  }
}

export async function createAddonBlock(
  addonInstallId: string,
  width: ChannelBlockWidth,
): Promise<ActionResult<ChannelBlockView>> {
  if (isStudioMock()) {
    return { error: mockError() };
  }
  try {
    const { data } = await requestJson<ChannelBlockView>(
      '/api/me/channel/blocks',
      {
        method: 'POST',
        body: JSON.stringify({
          type: 'ADDON',
          width,
          configJson: { addonInstallId },
        }),
      },
    );
    return { error: null, data };
  } catch (err) {
    return failure(err, i18n.t('web:batch54.couldNotPlaceAddon'));
  }
}

export async function createLogoBlock(
  config: { assetId: string; url: string },
  width: ChannelBlockWidth = 'FULL',
): Promise<ActionResult<ChannelBlockView>> {
  if (isStudioMock()) {
    return {
      error: null,
      data: {
        id: `logo-block-${config.assetId}`,
        type: 'LOGO',
        width,
        position: 0,
        configJson: config,
      },
    };
  }
  try {
    const { data } = await requestJson<ChannelBlockView>(
      '/api/me/channel/blocks',
      {
        method: 'POST',
        body: JSON.stringify({
          type: 'LOGO',
          width,
          configJson: config,
        }),
      },
    );
    return { error: null, data };
  } catch (err) {
    return failure(err, i18n.t('web:batch54.couldNotPlaceLogo'));
  }
}

export async function patchChannelBlockWidth(
  id: string,
  width: ChannelBlockWidth,
): Promise<ActionResult<ChannelBlockView>> {
  if (isStudioMock()) {
    return { error: mockError() };
  }
  try {
    const { data } = await requestJson<ChannelBlockView>(
      `/api/me/channel/blocks/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ width }) },
    );
    return { error: null, data };
  } catch (err) {
    return failure(err, i18n.t('web:batch54.couldNotChangeWidth'));
  }
}

export async function reorderChannelBlocks(
  ids: string[],
): Promise<ActionResult> {
  if (isStudioMock()) {
    return { error: mockError() };
  }
  try {
    await requestJson<void>('/api/me/channel/blocks/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ids }),
    });
    return { error: null, data: undefined };
  } catch (err) {
    return failure(err, i18n.t('web:batch54.couldNotReorderLayout'));
  }
}

export async function deleteChannelBlock(id: string): Promise<ActionResult> {
  if (isStudioMock()) {
    return { error: mockError() };
  }
  try {
    await requestJson<void>(
      `/api/me/channel/blocks/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
    return { error: null, data: undefined };
  } catch (err) {
    return failure(err, i18n.t('web:batch52.couldNotRemoveBlock'));
  }
}
