// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as admin from '../../../api/admin';
import { AdoptionStatsPanel } from './AdoptionStatsPanel';

const series = [
  { date: '2026-11-29', count: 2 },
  { date: '2026-11-30', count: 5 },
];

const stats: admin.AdminAdoptionStats = {
  days: 30,
  registrations: {
    total: 412,
    last7d: 38,
    previous7d: 29,
    period: 131,
    previousPeriod: 131,
    series,
  },
  uploads: {
    total: 1290,
    last7d: 10,
    previous7d: 0,
    period: 100,
    previousPeriod: 120,
    series,
    privateInPeriod: 25,
    failedInPeriod: 4,
  },
  uploaders: { activeInPeriod: 52, newInPeriod: 21, repeatInPeriod: 29 },
  funnel: { registered: 131, verified: 104, uploaded: 37, published: 33 },
  activation: {
    cohortSize: 96,
    uploadedWithin7d: 27,
    rate: 0.28,
    medianHoursToFirstUpload: 20.5,
  },
  verificationRate: 0.79,
  listens: { last7d: 5120, previous7d: 4630 },
};

describe('trendOf', () => {
  it('describes growth, decline and a missing baseline', () => {
    expect(admin.trendOf(38, 29)).toEqual({ direction: 'up', percent: 31 });
    expect(admin.trendOf(80, 100)).toEqual({ direction: 'down', percent: -20 });
    expect(admin.trendOf(5, 0)).toEqual({ direction: 'up', percent: null });
    expect(admin.trendOf(0, 0)).toEqual({ direction: 'flat', percent: 0 });
  });
});

describe('formatHours / formatRate', () => {
  it('formats durations and rates, with a dash when unknown', () => {
    expect(admin.formatHours(null)).toBe('—');
    expect(admin.formatHours(0.5)).toBe('30 min');
    expect(admin.formatHours(20.5)).toBe('20.5 h');
    expect(admin.formatHours(96)).toBe('4 d');
    expect(admin.formatRate(null)).toBe('—');
    expect(admin.formatRate(0.29)).toBe('29%');
  });
});

describe('AdoptionStatsPanel', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows registrations, uploads, activation health and the funnel', async () => {
    vi.spyOn(admin, 'fetchAdminAdoptionStats').mockResolvedValue(stats);
    await act(async () => {
      render(<AdoptionStatsPanel />);
    });
    expect(screen.getByText('New registrations, 7 days')).toBeTruthy();
    expect(screen.getByText('38')).toBeTruthy();
    expect(screen.getByText(/\+31% vs previous 7 days/)).toBeTruthy();
    expect(
      screen.getByText(/Up from none in the previous 7 days/),
    ).toBeTruthy();
    expect(screen.getByText('Uploaded within 7 days')).toBeTruthy();
    expect(screen.getAllByText('28%').length).toBeGreaterThan(0);
    expect(screen.getByText('20.5 h')).toBeTruthy();
    expect(screen.getByText('4%')).toBeTruthy();
    expect(screen.getByText('Has a public track')).toBeTruthy();
    expect(screen.getAllByRole('img')).toHaveLength(2);
  });

  it('says so when the stats cannot be loaded', async () => {
    vi.spyOn(admin, 'fetchAdminAdoptionStats').mockResolvedValue(null);
    await act(async () => {
      render(<AdoptionStatsPanel />);
    });
    expect(
      screen.getByText('Adoption stats are unavailable right now.'),
    ).toBeTruthy();
  });
});
