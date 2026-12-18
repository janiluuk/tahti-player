import type { SignalStatus } from './broadcast';
import type { FetchMeta } from './client';
import {
  getMockIngest,
  getMockSignalConnected,
} from './lazy-mock/mock-live-session';
import {
  allowMockFallback,
  apiErrorMeta,
  isForceMock,
  mockFallbackMeta,
} from './mode';
import { requestJson } from './request-json';

export async function fetchSignalStatus(): Promise<{
  data: SignalStatus;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: {
        connected: getMockSignalConnected(),
        codec: getMockSignalConnected() ? 'aac' : null,
        bitrateKbps: getMockSignalConnected() ? 160 : null,
        listeners: getMockSignalConnected() ? 1 : null,
        ...getMockIngest(),
      },
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<SignalStatus>(
      '/api/me/stream-settings/status',
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return {
      data: {
        connected: false,
        codec: null,
        bitrateKbps: null,
        listeners: null,
        ingest: 'disconnected',
        reconnectDeadline: null,
      },
      meta: allowMockFallback() ? mockFallbackMeta(err) : apiErrorMeta(err),
    };
  }
}
