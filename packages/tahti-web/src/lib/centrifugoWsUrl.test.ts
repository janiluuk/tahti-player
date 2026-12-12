import { afterEach, describe, expect, it, vi } from 'vitest';

import { centrifugoWsUrl } from './centrifugoWsUrl';

describe('centrifugoWsUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns VITE_CENTRIFUGO_WS when explicitly configured', () => {
    vi.stubEnv('VITE_CENTRIFUGO_WS', 'wss://custom.example/ws');
    expect(centrifugoWsUrl()).toBe('wss://custom.example/ws');
  });

  it('falls back to localhost in DEV mode when env var is empty', () => {
    vi.stubEnv('VITE_CENTRIFUGO_WS', '');
    vi.stubEnv('DEV', true);
    expect(centrifugoWsUrl()).toBe('ws://localhost:8000/connection/websocket');
  });

  it('falls back to production chat host when not in DEV mode', () => {
    vi.stubEnv('VITE_CENTRIFUGO_WS', '');
    vi.stubEnv('DEV', false);
    expect(centrifugoWsUrl()).toBe(
      'wss://chat.tahti.live/connection/websocket',
    );
  });
});
