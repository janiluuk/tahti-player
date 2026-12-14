// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AdminRightsCheckList } from '../../api/admin';
import { AdminRightsReviewPanel } from './AdminRightsReviewView';

const { fetchAdminRightsChecks, clearAdminRightsCheck } = vi.hoisted(() => ({
  fetchAdminRightsChecks: vi.fn(),
  clearAdminRightsCheck: vi.fn(),
}));

vi.mock('../../api/admin', () => ({
  fetchAdminRightsChecks,
  clearAdminRightsCheck,
}));

const list: AdminRightsCheckList = {
  items: [
    {
      id: 'rc-1',
      subjectType: 'SOUND',
      subjectId: 's1',
      soundId: 's1',
      title: 'Lifted Track',
      contentType: 'TRACK',
      provider: 'acoustid',
      outcome: 'MATCH',
      blocking: true,
      topScore: 0.97,
      match: { title: 'Original', artist: 'Someone Else', recordingId: null },
      signals: {
        isrc: 'GBAB12345678',
        label: null,
        storeMarkers: ['Beatport'],
      },
      owner: { username: 'uploader', displayName: 'Uploader' },
      rightsState: 'HELD',
      clearedAt: null,
      createdAt: '2026-12-14T10:00:00.000Z',
    },
  ],
  counts: { CLEAN: 9, MATCH: 1, SIGNALS: 2, UNCHECKED: 0, ERROR: 0 },
  heldCount: 1,
  checkingCount: 0,
};

describe('AdminRightsReviewPanel', () => {
  afterEach(cleanup);

  it('shows what a held track matched and releases it on request', async () => {
    fetchAdminRightsChecks.mockResolvedValue({
      data: list,
      meta: { source: 'api' },
    });
    clearAdminRightsCheck.mockResolvedValue({ ok: true });
    render(<AdminRightsReviewPanel />);

    expect(
      await screen.findByText('Matches Someone Else – Original (97%)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Clues: ISRC GBAB12345678 · Beatport'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('rights-summary')).toHaveTextContent(
      '9 clean, 1 matched, 2 with clues',
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Clear the hold on Lifted Track' }),
    );
    expect(clearAdminRightsCheck).toHaveBeenCalledWith('rc-1');
    await waitFor(() =>
      expect(screen.queryByText('Lifted Track')).not.toBeInTheDocument(),
    );
  });
});
