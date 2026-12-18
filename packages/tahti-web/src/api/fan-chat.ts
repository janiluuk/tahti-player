import { i18n } from '@tahti-player/i18n';

import { getJson } from './http';
import { mockFixture } from './lazy-mock/mock-overrides';
import { isStudioMock } from './mode';
import { requestJson } from './request-json';

export type FanChatToken = { token: string; handle: string; channel: string };

export const MOCK_FAN_CHAT_TOKEN = 'mock-token';

/** Connection token for the artist's fan-only room (`POST /api/chat/:slug/fan-token`). */
export async function requestFanChatToken(
  slug: string,
): Promise<{ ok: true; data: FanChatToken } | { ok: false; error: string }> {
  if (isStudioMock()) {
    return {
      ok: true,
      data: {
        token: MOCK_FAN_CHAT_TOKEN,
        handle: 'You',
        channel: `channel:${slug}:fans`,
      },
    };
  }
  try {
    const { data } = await requestJson<FanChatToken>(
      `/api/chat/${encodeURIComponent(slug)}/fan-token`,
      { method: 'POST' },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch55.couldNotOpenFanRoom'),
    };
  }
}

/** Recent fan-room messages, oldest first (`GET /api/chat/:slug/fan-history`). */
export async function fetchFanChatHistory(
  slug: string,
): Promise<Array<{ id?: string; handle: string; text: string; ts: number }>> {
  if (isStudioMock()) {
    return mockFixture('fanChatHistory', [], slug);
  }
  try {
    const data = await getJson<{
      messages?: Array<{
        id?: string;
        handle: string;
        text: string;
        ts: number;
      }>;
    }>(`/api/chat/${encodeURIComponent(slug)}/fan-history`);
    return Array.isArray(data.messages) ? data.messages : [];
  } catch {
    return [];
  }
}
