// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as broadcast from '../../../api/broadcast';
import { readDestinationRestore } from './broadcastSoftware';
import { MultistreamPanel } from './MultistreamPanel';

const YOUTUBE: broadcast.RtmpTarget = {
  id: 'yt',
  provider: 'YOUTUBE',
  label: 'YouTube',
  rtmpUrl: 'rtmp://a.rtmp.youtube.com/live2',
  alwaysMirror: false,
  enabled: false,
  keyLast4: 'abcd',
};

describe('MultistreamPanel destination ticks', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('ticks a destination on and remembers it by default', async () => {
    const patch = vi
      .spyOn(broadcast, 'patchRtmpTarget')
      .mockResolvedValue({ ok: true });
    const reload = vi.fn();
    render(<MultistreamPanel targets={[YOUTUBE]} reload={reload} />);

    expect(screen.getByTestId('multistream-remember')).toBeChecked();
    await act(async () => {
      fireEvent.click(
        screen.getByRole('checkbox', {
          name: 'Send this broadcast to YouTube',
        }),
      );
    });
    expect(patch).toHaveBeenCalledWith('yt', { enabled: true });
    expect(reload).toHaveBeenCalled();
    expect(readDestinationRestore()).toBeNull();
  });

  it('notes the earlier state when the tick is for this broadcast only', async () => {
    vi.spyOn(broadcast, 'patchRtmpTarget').mockResolvedValue({ ok: true });
    render(<MultistreamPanel targets={[YOUTUBE]} reload={vi.fn()} />);

    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Remember my choices for next broadcasts',
      }),
    );
    expect(
      window.localStorage.getItem('tahti.goLive.rememberDestinations'),
    ).toBe('false');
    expect(screen.getByText(/for this broadcast only/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(
        screen.getByRole('checkbox', {
          name: 'Send this broadcast to YouTube',
        }),
      );
    });
    expect(readDestinationRestore()).toEqual({
      states: { yt: false },
      wentLive: false,
    });
  });
});
