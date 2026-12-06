// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as registry from '../../api/admin/admin-registry-plugins';
import { AdminPluginsView } from './AdminPluginsView';

vi.mock('../../components/AdminGate', () => ({
  AdminGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../../components/AdminNav', () => ({
  AdminPageLayout: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

describe('AdminPluginsView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('lists registry plugins with status from installed add-ons', async () => {
    vi.spyOn(registry, 'fetchAdminPluginList').mockResolvedValue({
      data: [
        {
          id: 'nuclear-youtube',
          name: 'YouTube',
          version: '1.2.0',
          category: 'stream',
          downloadUrl: null,
          status: 'listed',
          moderationStatus: null,
          installedVersion: null,
        },
        {
          id: 'random-artist-week',
          name: 'Artist of the week',
          version: '1.1.0',
          category: 'widget',
          downloadUrl: null,
          status: 'update available',
          moderationStatus: 'APPROVED',
          installedVersion: '1.0.0',
        },
      ],
      meta: { source: 'mock', reason: 'test' },
    });
    render(<AdminPluginsView />);
    const table = await screen.findByTestId('admin-plugins-table');
    expect(within(table).getByText('YouTube')).toBeTruthy();
    expect(within(table).getByText('listed')).toBeTruthy();
    expect(within(table).getByText('update available')).toBeTruthy();
    expect(within(table).getByText(/1\.0\.0/)).toBeTruthy();
  });
});
