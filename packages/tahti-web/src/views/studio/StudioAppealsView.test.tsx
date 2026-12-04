// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../api/pattern-fraud-appeals';
import type { PatternFraudAppeal } from '../../api/pattern-fraud-appeals';
import { clearSnapshots } from '../../lib/useSnapshotFetch';
import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { StudioAppealsView } from './StudioAppealsView';

function appeal(patch: Partial<PatternFraudAppeal> = {}): PatternFraudAppeal {
  return {
    id: 'a1',
    code: 'BATCH_ACCOUNTS',
    body: 'Festival booth downloads.',
    status: 'OPEN',
    resolutionNote: null,
    resolvedAt: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    ...patch,
  };
}

function serve(rows: PatternFraudAppeal[]) {
  vi.spyOn(api, 'fetchMyPatternFraudAppeals').mockResolvedValue({
    data: rows,
    meta: { source: 'api' },
  });
}

beforeEach(() => {
  clearSnapshots();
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
  } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
});

describe('StudioAppealsView', () => {
  it('opens on the flag the notice named and files an appeal', async () => {
    serve([]);
    const file = vi.spyOn(api, 'filePatternFraudAppeal').mockResolvedValue({
      ok: true,
      data: appeal({ code: 'NETWORK_CLUSTERS' }),
    });
    await renderWithRouter(<StudioAppealsView />, {
      at: '/?code=NETWORK_CLUSTERS',
    });
    expect(await screen.findByText('No appeals yet')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Which flag/ }),
    ).toHaveTextContent('Many downloads from the same network');
    const send = screen.getByRole('button', { name: 'Send appeal' });
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByLabelText('What happened'), {
      target: { value: 'A campus radio linked the track.' },
    });
    await act(async () => {
      fireEvent.click(send);
    });
    expect(file).toHaveBeenCalledWith({
      code: 'NETWORK_CLUSTERS',
      body: 'A campus radio linked the track.',
    });
    expect(await screen.findByTestId('appeal-sent')).toBeTruthy();
  });

  it('shows the status and the board note, and blocks a second open appeal', async () => {
    serve([
      appeal(),
      appeal({
        id: 'a2',
        code: 'EVEN_INTERVALS',
        status: 'ACTIONED',
        resolutionNote: 'Units restored.',
      }),
    ]);
    await renderWithRouter(<StudioAppealsView />);
    const rows = await screen.findAllByTestId('my-appeal');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Waiting');
    expect(rows[1]).toHaveTextContent('Upheld');
    expect(rows[1]).toHaveTextContent('Units restored.');
    expect(
      screen.getByText(
        'You already have an open appeal for this flag. The board will answer it first.',
      ),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send appeal' })).toBeDisabled();
  });
});
