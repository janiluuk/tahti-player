import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  icecastAddress,
  markDestinationRestoreLive,
  noteDestinationBefore,
  readDestinationRestore,
  restoreOneOffDestinations,
} from './broadcastSoftware';

describe('icecastAddress', () => {
  it('splits a server URL into Traktor host and port', () => {
    expect(icecastAddress('https://ingest-icecast.tahti.live')).toEqual({
      host: 'ingest-icecast.tahti.live',
      port: '443',
      secure: true,
    });
    expect(icecastAddress('http://ingest.example:8000/')).toEqual({
      host: 'ingest.example',
      port: '8000',
      secure: false,
    });
    expect(icecastAddress('ingest.example:8010')).toMatchObject({
      host: 'ingest.example',
      port: '8010',
    });
  });
});

describe('one-off destinations', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('keeps the first state seen and only restores after going live', async () => {
    noteDestinationBefore('yt', false);
    noteDestinationBefore('yt', true);
    expect(readDestinationRestore()).toEqual({
      states: { yt: false },
      wentLive: false,
    });
    const patch = vi.fn(async () => ({ ok: true }));
    expect(
      await restoreOneOffDestinations([{ id: 'yt', enabled: true }], patch),
    ).toBe(false);
    expect(patch).not.toHaveBeenCalled();

    markDestinationRestoreLive();
    expect(
      await restoreOneOffDestinations(
        [
          { id: 'yt', enabled: true },
          { id: 'tw', enabled: true },
        ],
        patch,
      ),
    ).toBe(true);
    expect(patch).toHaveBeenCalledExactlyOnceWith('yt', false);
    expect(readDestinationRestore()).toBeNull();
  });

  it('keeps the note when a restore fails, to retry later', async () => {
    noteDestinationBefore('yt', false);
    markDestinationRestoreLive();
    await restoreOneOffDestinations(
      [{ id: 'yt', enabled: true }],
      async () => ({
        ok: false,
      }),
    );
    expect(readDestinationRestore()?.states).toEqual({ yt: false });
  });
});
