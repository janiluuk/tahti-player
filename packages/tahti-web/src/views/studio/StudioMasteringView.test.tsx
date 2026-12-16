// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as mastering from '../../api/mastering';
import type { MasteringJob } from '../../api/mastering';
import * as versions from '../../api/sound-versions';
import * as studio from '../../api/studio';
import * as peaks from '../../api/trackRowPeaks';
import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { StudioMasteringView } from './StudioMasteringView';

function job(patch: Partial<MasteringJob> = {}): MasteringJob {
  return {
    id: 'job-1',
    status: 'READY',
    referenceName: 'Ref Song',
    errorMessage: null,
    previewUrl: 'https://cdn.example/mastered.wav',
    versionId: null,
    expiresAt: '2026-12-21T10:00:00.000Z',
    createdAt: '2026-12-14T10:00:00.000Z',
    ...patch,
  };
}

function pickReference(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]');
  if (!input) {
    throw new Error('no file input');
  }
  fireEvent.change(input, {
    target: {
      files: [new File(['x'], 'Ref Song.wav', { type: 'audio/wav' })],
    },
  });
}

describe('StudioMasteringView', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        id: 'user-1',
        email: 'artist@tahti.live',
        username: 'artist',
        displayName: 'An Artist',
        role: 'ARTIST',
        isBoard: false,
        isMember: true,
        channel: { slug: 'artist', state: 'OFFLINE' },
      },
      hydrated: true,
      loading: false,
      profileLoaded: true,
    });
    vi.spyOn(studio, 'fetchEditorSource').mockResolvedValue({
      data: {
        url: 'https://cdn.example/original.mp3',
        durationSec: 60,
        title: 'First mix',
      },
      meta: { source: 'api' },
    });
    vi.spyOn(peaks, 'fetchTrackRowPeaks').mockResolvedValue({});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
  });

  it('uploads a reference and starts mastering on the server', async () => {
    vi.spyOn(mastering, 'fetchMastering')
      .mockResolvedValueOnce({ ok: true, data: null })
      .mockResolvedValue({
        ok: true,
        data: job({ status: 'PROCESSING', previewUrl: null }),
      });
    const start = vi
      .spyOn(mastering, 'startMastering')
      .mockResolvedValue({ ok: true, data: { jobId: 'job-1' } });
    const { container } = await renderWithRouter(
      <StudioMasteringView soundId="s1" />,
    );
    expect(await screen.findByText('First mix')).toBeTruthy();
    const button = screen.getByTestId('mastering-start');
    expect(button).toBeDisabled();
    pickReference(container);
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    await waitFor(() =>
      expect(start).toHaveBeenCalledWith('s1', expect.any(File)),
    );
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.queryByTestId('ab-compare')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Compare' })).toBeDisabled();
  });

  it('compares original and master side by side before saving a version', async () => {
    vi.spyOn(mastering, 'fetchMastering').mockResolvedValue({
      ok: true,
      data: job(),
    });
    const save = vi.spyOn(mastering, 'saveMastering').mockResolvedValue({
      ok: true,
      data: { versionId: 'v2', versionNumber: 2 },
    });
    const activate = vi
      .spyOn(versions, 'activateSoundVersion')
      .mockResolvedValue({ ok: true, data: [] });
    await renderWithRouter(<StudioMasteringView soundId="s1" />);

    expect(await screen.findByTestId('ab-compare')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Compare' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByTestId('mastering-waveform')).toBeTruthy();
    expect(
      (screen.getByTestId('ab-compare-audio-a') as HTMLAudioElement).src,
    ).toBe('https://cdn.example/original.mp3');
    expect(
      (screen.getByTestId('ab-compare-audio-b') as HTMLAudioElement).src,
    ).toBe('https://cdn.example/mastered.wav');

    fireEvent.click(screen.getByTestId('mastering-save'));
    await waitFor(() => expect(save).toHaveBeenCalledWith('s1', 'job-1'));
    expect(await screen.findByTestId('mastering-saved')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /live version/i }));
    await waitFor(() => expect(activate).toHaveBeenCalledWith('s1', 'v2'));
  });

  it('says why mastering failed', async () => {
    vi.spyOn(mastering, 'fetchMastering').mockResolvedValue({
      ok: true,
      data: job({
        status: 'ERROR',
        previewUrl: null,
        errorMessage: 'The track is too short',
      }),
    });
    await renderWithRouter(<StudioMasteringView soundId="s1" />);
    expect(await screen.findByText(/The track is too short/)).toBeTruthy();
  });
});
