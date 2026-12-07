// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../../../stores/authStore';
import { renderWithRouter } from '../../../test/renderWithRouter';
import { ReportsPanel } from './ReportsPanel';

vi.mock('../../../api/content-reports', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api/content-reports')>()),
  fetchMyReports: vi.fn(async () => ({
    data: [
      {
        id: '1',
        targetType: 'CHANNEL',
        targetLabel: 'aurora-copycat',
        targetUrl: null,
        reason: 'IMPERSONATION',
        status: 'REVIEWING',
        createdAt: '2026-12-05T10:00:00.000Z',
        resolvedAt: null,
      },
    ],
    meta: { source: 'api' },
  })),
  fetchReportsAboutMe: vi.fn(async () => ({
    data: [
      {
        id: '2',
        targetType: 'SOUND_ITEM',
        targetLabel: 'Night Drive',
        targetUrl: null,
        reason: 'COPYRIGHT',
        status: 'DISMISSED',
        createdAt: '2026-11-02T08:00:00.000Z',
        resolvedAt: '2026-11-03T12:00:00.000Z',
      },
    ],
    meta: { source: 'api' },
  })),
}));

describe('ReportsPanel', () => {
  afterEach(cleanup);

  it('shows where my report stands and, for artists, reports about their work', async () => {
    useAuthStore.setState({
      user: {
        id: 'u1',
        username: 'aurora',
        channel: { slug: 'aurora' },
      } as never,
    });
    await renderWithRouter(<ReportsPanel />);
    expect(await screen.findByText('aurora-copycat')).toBeTruthy();
    expect(screen.getByText('Being looked at')).toBeTruthy();
    expect(screen.getByText(/Impersonation/)).toBeTruthy();
    expect(await screen.findByText('Night Drive')).toBeTruthy();
    expect(screen.getByText('Left as is')).toBeTruthy();
  });

  it('leaves out reports about your work for listeners without a channel', async () => {
    useAuthStore.setState({ user: { id: 'u2', username: 'fan' } as never });
    await renderWithRouter(<ReportsPanel />);
    await screen.findByText('aurora-copycat');
    expect(screen.queryByText('Reports about your work')).toBeNull();
  });
});
