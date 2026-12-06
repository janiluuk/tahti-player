// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as usage from '../../../api/admin/admin-storage-usage';
import { StorageBackendsPanel } from './StorageBackendsPanel';

function mockUsage(data: usage.AdminStorageUsage | null) {
  vi.spyOn(usage, 'fetchAdminStorageUsage').mockResolvedValue({
    data,
    meta: { source: 'api' },
  });
}

describe('StorageBackendsPanel', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('shows each MinIO server and R2 with space and traffic', async () => {
    mockUsage(usage.mockStorageUsage(new Date('2026-12-06T12:00:00Z')));
    render(<StorageBackendsPanel />);
    const cdn = await screen.findByTestId('storage-backend-vimage');
    expect(within(cdn).getByText('cdn.tahti.live')).toBeTruthy();
    expect(within(cdn).getByText('25.6 GB')).toBeTruthy();
    expect(within(cdn).getByText('182.0 GB')).toBeTruthy();
    expect(within(cdn).getByText('hls-live')).toBeTruthy();
    const local = screen.getByTestId('storage-backend-tahti-local');
    expect(within(local).getByText('tahti.local')).toBeTruthy();
    const r2 = screen.getByTestId('storage-backend-r2');
    expect(within(r2).getByText('$0.00')).toBeTruthy();
    expect(within(r2).getAllByRole('listitem')).toHaveLength(30);
  });

  it('says which server is unreachable and when R2 is not set up', async () => {
    const data = usage.mockStorageUsage(new Date('2026-12-06T12:00:00Z'));
    data.minio[1] = {
      ...data.minio[1]!,
      reachable: false,
      error: 'connect EHOSTUNREACH',
    };
    data.r2 = { ...data.r2, configured: false };
    mockUsage(data);
    render(<StorageBackendsPanel />);
    const local = await screen.findByTestId('storage-backend-tahti-local');
    expect(within(local).getByRole('status').textContent).toContain(
      'connect EHOSTUNREACH',
    );
    expect(
      within(screen.getByTestId('storage-backend-r2')).getByRole('status')
        .textContent,
    ).toContain('R2_API_TOKEN');
  });

  it('offers a retry when usage fails to load', async () => {
    mockUsage(null);
    render(<StorageBackendsPanel />);
    expect(
      await screen.findByText('Storage usage couldn’t load.'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('shows an empty panel when no MinIO hosts and R2 tokens are missing', async () => {
    mockUsage({
      generatedAt: '2026-12-06T12:00:00Z',
      minio: [],
      r2: {
        configured: false,
        error: null,
        usedBytes: null,
        objects: null,
        buckets: [],
        days: [],
        estimatedMonthlyUsd: null,
      },
    });
    render(<StorageBackendsPanel />);
    expect(await screen.findByText('Usage isn’t available yet')).toBeTruthy();
    expect(
      screen.getByText(/adds the analytics tokens on the API host/),
    ).toBeTruthy();
    expect(screen.queryByTestId('storage-backend-r2')).toBeNull();
  });
});
