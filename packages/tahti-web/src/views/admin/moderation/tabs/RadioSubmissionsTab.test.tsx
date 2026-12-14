import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MediaArtworkDefaultProvider } from '@tahti-player/ui';

import * as radio from '../../../../api/admin/admin-radio-submissions';
import { RadioSubmissionsTab } from './RadioSubmissionsTab';

describe('RadioSubmissionsTab', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('says who is notified about a decision', async () => {
    vi.spyOn(radio, 'fetchAdminRadioSubmissions').mockResolvedValue({
      data: [
        {
          id: 's1',
          status: 'PENDING',
          createdAt: '2026-10-20T09:30:00.000Z',
          submitter: { username: 'kaiku', displayName: 'Kaiku' },
          sound: {
            id: 'snd1',
            title: 'Night drive',
            artistName: 'Kaiku',
            durationSec: 200,
            bannerUrl: null,
            audioUrl: null,
          },
        },
      ] as radio.AdminRadioSubmission[],
      meta: { source: 'api' },
    });
    await act(async () => {
      render(<RadioSubmissionsTab />);
    });
    expect(screen.getByLabelText('Note to the artist (optional)')).toBeTruthy();
    expect(
      screen.getByText(/The artist is notified when you approve/),
    ).toBeTruthy();
  });

  it('shows why a track came back for audit', async () => {
    vi.spyOn(radio, 'fetchAdminRadioSubmissions').mockResolvedValue({
      data: [
        {
          id: 's1',
          status: 'PENDING',
          rejectionNote: null,
          batchNote: 'Audio file missing from storage (404)',
          createdAt: '2026-10-20T09:30:00.000Z',
          submitter: { username: 'kaiku', displayName: 'Kaiku' },
          sound: {
            id: 'snd1',
            title: 'Night drive',
            artistName: 'Kaiku',
            durationSec: 200,
            bannerUrl: null,
            audioUrl: null,
          },
        },
      ],
      meta: { source: 'api' },
    });
    await act(async () => {
      render(<RadioSubmissionsTab />);
    });
    expect(
      screen.getByText('Note: Audio file missing from storage (404)'),
    ).toBeTruthy();
  });

  it('shows the default artwork, not initials, when the sound has no cover', async () => {
    vi.spyOn(radio, 'fetchAdminRadioSubmissions').mockResolvedValue({
      data: [
        {
          id: 's1',
          status: 'PENDING',
          createdAt: '2026-10-20T09:30:00.000Z',
          submitter: { username: 'kaiku', displayName: 'Kaiku' },
          sound: {
            id: 'snd1',
            title: 'Night drive',
            artistName: 'Kaiku',
            durationSec: 200,
            bannerUrl: null,
            audioUrl: null,
          },
        },
      ] as radio.AdminRadioSubmission[],
      meta: { source: 'api' },
    });
    let container!: HTMLElement;
    await act(async () => {
      container = render(
        <MediaArtworkDefaultProvider value={(seed) => `/artwork/${seed}.webp`}>
          <RadioSubmissionsTab />
        </MediaArtworkDefaultProvider>,
      ).container;
    });
    expect(
      container.querySelector('img[src="/artwork/snd1.webp"]'),
    ).toBeTruthy();
    expect(screen.queryByText('NI')).toBeNull();
  });
});
