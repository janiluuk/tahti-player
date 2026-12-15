// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as sources from '../../api/admin/admin-event-sources';
import { AdminEventSourcesPanel } from './AdminEventSourcesPanel';

describe('AdminEventSourcesPanel', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('lists each source with its counts and marks removed ones', async () => {
    vi.spyOn(sources, 'fetchAdminEventSources').mockResolvedValue({
      data: [
        {
          kind: 'discord-channel',
          id: '222222222222222222',
          label: 'gigs',
          configured: true,
          total: 1,
          upcoming: 1,
          lastImportedAt: '2026-12-13T03:36:00.000Z',
        },
        {
          kind: 'calendar',
          id: 'ics:old.example:1a2b3c4d',
          label: 'old.example',
          configured: false,
          total: 3,
          upcoming: 0,
          lastImportedAt: null,
        },
      ],
      meta: { source: 'api' },
    });
    render(<AdminEventSourcesPanel />);
    const list = await screen.findByTestId('admin-event-sources');
    const [channel, calendar] = within(list).getAllByRole('listitem');
    expect(channel).toHaveTextContent('gigs');
    expect(channel).toHaveTextContent('Discord channel');
    expect(channel).toHaveTextContent('1 event, 1 upcoming');
    expect(channel).toHaveTextContent('last added');
    expect(calendar).toHaveTextContent('3 events, 0 upcoming');
    expect(calendar).toHaveTextContent('No longer set up');
    expect(calendar).not.toHaveTextContent('last added');
    expect(
      screen.getByRole('button', { name: 'Import city events now' }),
    ).toBeTruthy();
  });

  it('says when no source is set up', async () => {
    vi.spyOn(sources, 'fetchAdminEventSources').mockResolvedValue({
      data: [],
      meta: { source: 'api' },
    });
    render(<AdminEventSourcesPanel />);
    expect(
      await screen.findByText('No event sources are set up yet.'),
    ).toBeTruthy();
  });
});
