import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchOAuthProviders } from '../api/oauth';
import {
  persistListenerSignup,
  persistPendingArtistKind,
} from '../lib/pendingArtistKind';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { AuthDialog } from './AuthDialog';
import { resetOAuthProvidersForTests } from './OAuthSignInButtons';

vi.mock('../api/oauth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/oauth')>()),
  fetchOAuthProviders: vi.fn(),
}));

vi.mock('../api/username-available', () => ({
  fetchUsernameAvailability: vi.fn(async () => ({ available: true })),
}));

vi.mock('../lib/pendingArtistKind', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/pendingArtistKind')>()),
  persistPendingArtistKind: vi.fn(),
  persistListenerSignup: vi.fn(),
}));

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

function fillJoin(email = 'artist@example.com') {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), {
    target: { value: 'Password-A1' },
  });
  fireEvent.change(screen.getByLabelText('Confirm password'), {
    target: { value: 'Password-A1' },
  });
}

describe('AuthDialog join tabs', () => {
  beforeEach(() => {
    resetOAuthProvidersForTests();
    vi.mocked(fetchOAuthProviders).mockResolvedValue({
      data: [],
      meta: { source: 'api' },
    });
    vi.mocked(persistPendingArtistKind).mockClear();
    vi.mocked(persistListenerSignup).mockClear();
    useAuthStore.setState({
      loading: false,
      error: null,
      fieldErrors: null,
      totpChallengeId: null,
      user: null,
      clearError: vi.fn(),
      register: vi.fn(async () => 'ok'),
      tryLoginAfterVerification: vi.fn(async () => ({ status: 'waiting' })),
    });
  });

  it('shows Listener and Artist tabs on join', () => {
    useAuthModalStore.getState().open('join');
    render(<AuthDialog />);
    expect(
      screen.getByRole('tablist', { name: 'Account type' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Listener' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Artist' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    expect(screen.queryByLabelText('Artist name')).toBeNull();
    expect(screen.queryByLabelText('Handle')).toBeNull();
  });

  it('preselects Artist when opened as artist', () => {
    useAuthModalStore.getState().open('join', { joinKind: 'SINGLE' });
    render(<AuthDialog />);
    expect(screen.getByRole('tab', { name: 'Artist' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.getByText(/set your artist name, handle and channel in Studio/i),
    ).toBeVisible();
  });

  it('remembers artist intent after create without extra fields', async () => {
    useAuthModalStore.getState().open('join', { joinKind: 'SINGLE' });
    render(<AuthDialog />);
    fillJoin();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => {
      expect(persistPendingArtistKind).toHaveBeenCalledWith('SINGLE');
    });
    expect(persistListenerSignup).not.toHaveBeenCalled();
  });

  it('keeps band preselect as Artist and stores COLLECTIVE', async () => {
    useAuthModalStore.getState().open('join', { joinKind: 'COLLECTIVE' });
    render(<AuthDialog />);
    expect(screen.getByRole('tab', { name: 'Artist' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    fillJoin('band@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => {
      expect(persistPendingArtistKind).toHaveBeenCalledWith('COLLECTIVE');
    });
  });

  it('stores listener signup when the Listener tab is used', async () => {
    useAuthModalStore.getState().open('join', { joinKind: 'LISTENER' });
    render(<AuthDialog />);
    fillJoin('listener@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => {
      expect(persistListenerSignup).toHaveBeenCalledWith({
        email: 'listener@example.com',
        username: 'listener',
      });
    });
    expect(persistPendingArtistKind).not.toHaveBeenCalled();
  });

  it('switches tabs without adding artist fields', async () => {
    useAuthModalStore.getState().open('join');
    render(<AuthDialog />);
    fireEvent.click(screen.getByRole('tab', { name: 'Artist' }));
    expect(screen.getByRole('tab', { name: 'Artist' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByLabelText('Artist name')).toBeNull();
    expect(
      screen.getByText(/set your artist name, handle and channel in Studio/i),
    ).toBeVisible();
  });
});
