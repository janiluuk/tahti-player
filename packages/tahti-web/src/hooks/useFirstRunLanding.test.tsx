// @vitest-environment jsdom
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchStudioSoundCount } from '../api/studio';
import { markInteractiveSignIn } from '../lib/firstRunLanding';
import { useAuthStore } from '../stores/authStore';
import { renderWithRouter } from '../test/renderWithRouter';
import { useFirstRunLanding } from './useFirstRunLanding';

vi.mock('../api/studio', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/studio')>()),
  fetchStudioSoundCount: vi.fn(),
}));

function Probe() {
  useFirstRunLanding();
  return <p>listen</p>;
}

const artist = {
  id: 'a1',
  email: '',
  username: 'artist',
  displayName: 'Artist',
  role: 'ARTIST' as const,
  isBoard: false,
  isMember: false,
  channel: { slug: 'artist', state: 'OFFLINE' as const },
};

async function signInWithTracks(count: number) {
  vi.mocked(fetchStudioSoundCount).mockResolvedValue({
    data: count,
    meta: { source: 'api' },
  });
  useAuthStore.setState({ user: null, profileLoaded: false, hydrated: true });
  const result = await renderWithRouter(<Probe />, { paths: ['/studio'] });
  markInteractiveSignIn();
  await act(async () => {
    useAuthStore.setState({ user: artist, profileLoaded: true });
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return result;
}

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null, profileLoaded: false });
});

describe('useFirstRunLanding', () => {
  it('takes a new artist from Listen to Studio after signing in', async () => {
    const { router } = await signInWithTracks(0);
    expect(router.state.location.pathname).toBe('/studio');
    expect(screen.getByTestId('routed-to')).toHaveTextContent('/studio');
  });

  it('leaves an artist with tracks on Listen', async () => {
    const { router } = await signInWithTracks(3);
    expect(router.state.location.pathname).toBe('/');
  });
});
