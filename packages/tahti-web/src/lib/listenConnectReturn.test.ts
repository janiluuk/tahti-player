import { afterEach, describe, expect, it } from 'vitest';

import {
  markListenConnectReturn,
  takeListenConnectReturn,
} from './listenConnectReturn';

describe('listenConnectReturn', () => {
  afterEach(() => {
    sessionStorage.clear();
  });

  it('sends a SoundCloud connect started on Listen back to Listen once', () => {
    markListenConnectReturn('soundcloud');
    expect(takeListenConnectReturn('soundcloud', 'connected')).toBe(
      '/?sc=connected',
    );
    expect(takeListenConnectReturn('soundcloud', 'connected')).toBeNull();
  });

  it('leaves other connects on their own page', () => {
    expect(takeListenConnectReturn('soundcloud', 'connected')).toBeNull();
    markListenConnectReturn('spotify');
    expect(takeListenConnectReturn('soundcloud', 'connected')).toBeNull();
  });

  it('treats a missing status as a failed connect', () => {
    markListenConnectReturn('soundcloud');
    expect(takeListenConnectReturn('soundcloud', undefined)).toBe('/?sc=error');
  });
});
