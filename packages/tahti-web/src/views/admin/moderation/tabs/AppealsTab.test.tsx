// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../../../api/pattern-fraud-appeals';
import type { AdminPatternFraudAppeal } from '../../../../api/pattern-fraud-appeals';
import { clearSnapshots } from '../../../../lib/useSnapshotFetch';
import { renderWithRouter } from '../../../../test/renderWithRouter';
import { AppealsTab } from './AppealsTab';

const open: AdminPatternFraudAppeal = {
  id: 'a1',
  code: 'RECIPROCAL_RINGS',
  body: 'We are a duo and download each other for DJ sets.',
  status: 'OPEN',
  artistUsername: 'duo',
  artistDisplayName: 'The Duo',
  resolutionNote: null,
  resolvedAt: null,
  createdAt: '2026-12-02T10:00:00.000Z',
};

beforeEach(() => {
  clearSnapshots();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AppealsTab', () => {
  it('lists open appeals and closes one with a note for the artist', async () => {
    const list = vi
      .spyOn(api, 'fetchAdminPatternFraudAppeals')
      .mockResolvedValue({ data: [open], meta: { source: 'api' } });
    const resolve = vi
      .spyOn(api, 'resolvePatternFraudAppeal')
      .mockResolvedValue({ ok: true });
    await renderWithRouter(<AppealsTab />);
    const row = await screen.findByTestId('admin-appeal');
    expect(row).toHaveTextContent('reciprocal rings');
    expect(row).toHaveTextContent('The Duo');
    expect(list).toHaveBeenCalledWith('OPEN');
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Note to the artist' }),
      {
        target: { value: 'A duo, fine.' },
      },
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Uphold' }));
    });
    expect(resolve).toHaveBeenCalledWith('a1', 'ACTIONED', 'A duo, fine.');
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('shows the outcome instead of actions on a closed appeal', async () => {
    vi.spyOn(api, 'fetchAdminPatternFraudAppeals').mockResolvedValue({
      data: [
        { ...open, status: 'DISMISSED', resolutionNote: 'Pattern holds.' },
      ],
      meta: { source: 'api' },
    });
    await renderWithRouter(<AppealsTab />);
    const row = await screen.findByTestId('admin-appeal');
    expect(row).toHaveTextContent('Flag kept');
    expect(row).toHaveTextContent('Pattern holds.');
    expect(screen.queryByRole('button', { name: 'Uphold' })).toBeNull();
  });
});
