import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkSlugAvailable, updateChannelSlug } from '../api/channel-design';
import { fetchMeProfile, patchMeProfile } from '../api/studio-extras';
import { useAuthStore } from '../stores/authStore';
import { OnboardingView } from './OnboardingView';

const navigate = vi.hoisted(() => vi.fn());

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => navigate,
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('../api/channel-design', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/channel-design')>()),
  checkSlugAvailable: vi.fn(),
  updateChannelSlug: vi.fn(),
}));
vi.mock('../api/studio-extras', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/studio-extras')>()),
  fetchMeProfile: vi.fn(),
  patchMeProfile: vi.fn(),
}));
vi.mock('../components/GenrePicker', () => ({ GenrePicker: () => null }));

const refresh = vi.fn(async () => {});

async function renderWithNewDomain() {
  render(<OnboardingView />);
  fireEvent.click(await screen.findByRole('tab', { name: /Location/ }));
  fireEvent.change(screen.getByLabelText('Your Tahti domain'), {
    target: { value: 'new-name' },
  });
  await screen.findByText(/Available/);
}

describe('OnboardingView Finish', () => {
  beforeEach(() => {
    vi.mocked(fetchMeProfile).mockResolvedValue({
      data: { displayName: 'Artist' },
      meta: { source: 'api' },
    } as Awaited<ReturnType<typeof fetchMeProfile>>);
    vi.mocked(checkSlugAvailable).mockResolvedValue({ available: true });
    vi.mocked(patchMeProfile).mockResolvedValue({ ok: true } as Awaited<
      ReturnType<typeof patchMeProfile>
    >);
    useAuthStore.setState({
      hydrated: true,
      profileLoaded: true,
      refresh,
      user: {
        id: 'u1',
        username: 'artist',
        displayName: 'Artist',
        role: 'ARTIST',
        roles: ['ARTIST'],
        channel: { id: 'c1', slug: 'artist' },
      } as never,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, hydrated: false });
  });

  it('stays on the page when the domain rename fails', async () => {
    vi.mocked(updateChannelSlug).mockResolvedValue({
      ok: false,
      error: 'That domain is taken.',
    } as Awaited<ReturnType<typeof updateChannelSlug>>);
    await renderWithNewDomain();

    fireEvent.click(screen.getByRole('button', { name: 'Finish setup' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('That domain is taken.'),
    );
    expect(patchMeProfile).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Your Tahti domain')).toHaveProperty(
      'value',
      'new-name',
    );
  });

  it('stays on the page when the profile save fails, and does not rename twice on retry', async () => {
    vi.mocked(updateChannelSlug).mockResolvedValue({ ok: true } as Awaited<
      ReturnType<typeof updateChannelSlug>
    >);
    vi.mocked(patchMeProfile).mockResolvedValueOnce({
      ok: false,
      error: 'Profile save failed.',
    } as Awaited<ReturnType<typeof patchMeProfile>>);
    await renderWithNewDomain();

    fireEvent.click(screen.getByRole('button', { name: 'Finish setup' }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Profile save failed.'),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Finish setup' }));
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: '/studio' }),
    );
    expect(updateChannelSlug).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Profile set up.');
  });
});

describe('OnboardingView signed out', () => {
  it('titles the page and offers Log in instead of rendering nothing', () => {
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
    render(<OnboardingView />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Welcome to Tahti' }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeTruthy();
  });
});
