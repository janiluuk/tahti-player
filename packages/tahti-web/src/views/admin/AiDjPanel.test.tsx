// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as aiDj from '../../api/ai-dj';
import { renderWithRouter } from '../../test/renderWithRouter';
import { AiDjPanel } from './AiDjPanel';

const settings: aiDj.AiDjSettings = {
  enabled: false,
  chattiness: 1,
  stationSlugs: ['tahti-radio'],
  languages: ['en'],
  requireReview: true,
  requestsOpen: false,
  availableStations: [
    { slug: 'tahti-radio', name: 'Tahti Radio' },
    { slug: 'tahti-selects', name: 'Tahti Selects' },
  ],
  backendConfigured: false,
  updatedAt: null,
};

const segment = (
  id: string,
  status: aiDj.AiDjSegmentStatus,
  text: string,
  rejectReason: string | null = null,
): aiDj.AiDjSegment => ({
  id,
  channelSlug: 'tahti-radio',
  kind: 'TRACK_INTRO',
  language: 'en',
  text,
  facts: {},
  status,
  rejectReason,
  targetSoundTitle: 'Atmos',
  renderStatus: null,
  audioUrl: null,
  durationSec: null,
  expiresAt: '2026-12-14T12:00:00.000Z',
  createdAt: '2026-12-07T12:00:00.000Z',
  reviewedAt: null,
});

vi.mock('../../api/ai-dj', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/ai-dj')>()),
  fetchAiDjSettings: vi.fn(async () => ({
    data: settings,
    meta: { source: 'api' },
  })),
  updateAiDjSettings: vi.fn(async (patch: aiDj.AiDjSettingsPatch) => ({
    ok: true,
    data: { ...settings, ...patch },
  })),
  fetchAiDjSegments: vi.fn(async () => ({
    data: {
      segments: [
        segment('s1', 'PENDING_REVIEW', 'Next up, Atmos.'),
        segment(
          's2',
          'PENDING_REVIEW',
          'More at tahti dot live slash releases.',
          'Names a link that is not in the facts: releases',
        ),
      ].map((s, i) => (i === 1 ? { ...s, status: 'FAILED' as const } : s)),
      counts: { PENDING_REVIEW: 1, APPROVED: 0, REJECTED: 0, FAILED: 1 },
    },
    meta: { source: 'api' },
  })),
  reviewAiDjSegment: vi.fn(async () => ({ ok: true })),
  fetchAiDjTemplates: vi.fn(async () => ({
    data: [],
    meta: { source: 'api' },
  })),
}));

describe('AiDjPanel', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('says when the server has no AI hosts and switches the AI DJ on', async () => {
    await renderWithRouter(<AiDjPanel />);
    expect(await screen.findByText(/AI_DJ_LOCALAI_HOSTS/)).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: 'AI DJ on' }));
    await waitFor(() =>
      expect(aiDj.updateAiDjSettings).toHaveBeenCalledWith({ enabled: true }),
    );
  });

  it('approves waiting talk and only lets failed talk be rejected', async () => {
    await renderWithRouter(<AiDjPanel />);
    const waiting = (await screen.findByText('Next up, Atmos.')).closest('li')!;
    fireEvent.click(within(waiting).getByRole('button', { name: 'Approve' }));
    await waitFor(() =>
      expect(aiDj.reviewAiDjSegment).toHaveBeenCalledWith('s1', 'approve'),
    );

    const failed = screen
      .getByText('More at tahti dot live slash releases.')
      .closest('li')!;
    expect(
      within(failed).queryByRole('button', { name: 'Approve' }),
    ).toBeNull();
    expect(
      within(failed).getByText(/Names a link that is not in the facts/),
    ).toBeTruthy();
    expect(within(failed).getByRole('button', { name: 'Reject' })).toBeTruthy();
  });
});
