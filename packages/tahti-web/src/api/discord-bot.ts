import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
import {
  allowMockFallback,
  apiErrorMeta,
  isStudioMock,
  mockFallbackMeta,
  type FetchMeta,
} from './mode';
import { requestJson, RequestJsonError } from './request-json';

export type DiscordBotSettings = {
  clientId: string;
  tokenConfigured: boolean;
  tokenHint: string | null;
  source: 'database' | 'env' | 'none';
};

function mockSettings(): DiscordBotSettings {
  return {
    clientId: '1168742859038531594',
    tokenConfigured: true,
    tokenHint: '••••f4eb',
    source: 'database',
  };
}

async function getJson<T>(path: string): Promise<T> {
  const { data } = await requestJson<T>(path);
  return data;
}

async function sendJson<T>(path: string, body: unknown): Promise<T> {
  try {
    const { data } = await requestJson<T>(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    return data;
  } catch (err) {
    if (err instanceof RequestJsonError) {
      throw new Error(err.message, { cause: err });
    }
    throw err;
  }
}

export async function fetchDiscordBotSettings(): Promise<{
  data: DiscordBotSettings;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockSettings(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<DiscordBotSettings>('/api/admin/discord-bot');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    if (allowMockFallback()) {
      return { data: mockSettings(), meta: mockFallbackMeta(err) };
    }
    return {
      data: {
        clientId: '',
        tokenConfigured: false,
        tokenHint: null,
        source: 'none',
      },
      meta: apiErrorMeta(err),
    };
  }
}

export async function saveDiscordBotSettings(input: {
  clientId: string;
  token?: string;
}): Promise<
  { ok: true; data: DiscordBotSettings } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    return {
      ok: true,
      data: {
        clientId: input.clientId,
        tokenConfigured: true,
        tokenHint: input.token ? `••••${input.token.slice(-4)}` : '••••f4eb',
        source: 'database',
      },
    };
  }
  try {
    const data = await sendJson<DiscordBotSettings>(
      '/api/admin/discord-bot',
      input,
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch55.failedToSaveDiscord'),
    };
  }
}

/** Restart the radio-discord-bot container through the orchestrator (board
 * only; audited). A 409 means the bot isn't running at all. */
export async function restartDiscordBot(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    return { ok: true };
  }
  try {
    await requestJson('/api/admin/discord-bot/restart', { method: 'POST' });
    return { ok: true };
  } catch (err) {
    if (err instanceof RequestJsonError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.restartFailed'),
    };
  }
}
