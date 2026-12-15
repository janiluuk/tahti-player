// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as broadcast from '../../../api/broadcast';
import { BroadcastCredentialsPanel } from './BroadcastCredentialsPanel';
import type { GoLiveState } from './useGoLiveState';

const SETTINGS: broadcast.StreamSettings = {
  rtmp: { server: 'rtmp://ingest/live', streamKey: 'slug__old' },
  icecast: {
    server: 'https://icecast',
    mount: '/slug',
    password: 'old-pass',
  },
  hlsUrl: 'https://hls/slug.m3u8',
};

function Harness({ channelState }: { channelState: string }) {
  const [settings, setSettings] = useState<broadcast.StreamSettings | null>(
    SETTINGS,
  );
  const state = {
    settings,
    setSettings,
    channelState,
    displayName: 'Artist',
    slug: 'slug',
  } as unknown as GoLiveState;
  return (
    <>
      <BroadcastCredentialsPanel state={state} />
      <output data-testid="key">{settings?.rtmp.streamKey}</output>
    </>
  );
}

beforeEach(() => {
  window.localStorage.removeItem('tahti.goLive.software');
});

describe('BroadcastCredentialsPanel rotation', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('makes a new stream key after a confirmation that mentions the live grace period', async () => {
    const rotate = vi
      .spyOn(broadcast, 'rotateRtmpStreamKey')
      .mockResolvedValue({ ok: true, streamKey: 'slug__new' });
    render(<Harness channelState="LIVE" />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Make a new stream key' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('keeps working for 24 hours');
    expect(
      within(dialog).getByRole('button', { name: 'Make a new one' }).className,
    ).toContain('bg-accent-red');
    expect(rotate).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'Make a new one' }),
      );
    });

    expect(rotate).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('key').textContent).toBe('slug__new');
  });

  it('rotates the Icecast password and warns it stops working when offline', async () => {
    const rotate = vi
      .spyOn(broadcast, 'rotateIcecastPassword')
      .mockResolvedValue({ ok: true, password: 'new-pass' });
    window.localStorage.setItem('tahti.goLive.software', 'icecast');
    render(<Harness channelState="OFFLINE" />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Make a new Icecast password' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('stops working right away');
    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'Make a new one' }),
      );
    });
    expect(rotate).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Show Password' }));
    expect(screen.getByText('new-pass')).toBeTruthy();
  });
});

describe('BroadcastCredentialsPanel software choice', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.removeItem('tahti.goLive.software');
  });

  it('shows OBS fields and steps by default, without a hidden options toggle', () => {
    render(<Harness channelState="OFFLINE" />);
    expect(screen.getByText('rtmp://ingest/live')).toBeTruthy();
    expect(screen.getByTestId('broadcast-setup-steps-obs')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Show broadcasting options' }),
    ).toBeNull();
  });

  it('gives Traktor its address, port and mount path apart, and remembers the pick', () => {
    const { unmount } = render(<Harness channelState="OFFLINE" />);
    fireEvent.click(screen.getByRole('radio', { name: /Traktor/ }));
    expect(screen.getByText('icecast')).toBeTruthy();
    expect(screen.getByText('443')).toBeTruthy();
    expect(screen.getByText('/slug')).toBeTruthy();
    expect(screen.getByTestId('broadcast-setup-steps-traktor')).toBeTruthy();
    unmount();
    render(<Harness channelState="OFFLINE" />);
    expect(screen.getByTestId('broadcast-setup-steps-traktor')).toBeTruthy();
  });
});

describe('BroadcastCredentialsPanel load failure', () => {
  afterEach(cleanup);

  it('offers Retry when the stream settings failed to load', () => {
    const reload = vi.fn(async () => undefined);
    const state = {
      settings: null,
      settingsError: 'HTTP 502',
      reload,
      setSettings: vi.fn(),
      channelState: 'OFFLINE',
      slug: 'slug',
    } as unknown as GoLiveState;
    render(<BroadcastCredentialsPanel state={state} />);
    expect(
      screen.getByText('Could not load your stream settings'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(reload).toHaveBeenCalled();
  });
});
