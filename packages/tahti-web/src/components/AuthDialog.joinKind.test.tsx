import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchOAuthProviders } from '../api/oauth';
import { persistPendingArtistKind } from '../lib/pendingArtistKind';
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

describe('AuthDialog join preselect', () => {
  beforeEach(() => {
    resetOAuthProvidersForTests();
    vi.mocked(fetchOAuthProviders).mockResolvedValue({
      data: [],
      meta: { source: 'api' },
    });
    useAuthStore.setState({
      loading: false,
      error: null,
      totpChallengeId: null,
      user: null,
      clearError: vi.fn(),
      register: vi.fn(async () => 'ok'),
      tryLoginAfterVerification: vi.fn(async () => ({ status: 'waiting' })),
    });
  });

  it('keeps the join form email-only even when opened as listener', () => {
    useAuthModalStore.getState().open('join', { joinKind: 'LISTENER' });
    render(<AuthDialog />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.queryByLabelText('Display name')).toBeNull();
    expect(screen.queryByLabelText('Artist name')).toBeNull();
  });

  it('defaults to a simple join form without a preselect', () => {
    useAuthModalStore.getState().open('join');
    render(<AuthDialog />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.queryByLabelText('Artist name')).toBeNull();
  });

  it('remembers an artist joinKind after create without showing artist fields', async () => {
    useAuthModalStore.getState().open('join', { joinKind: 'SINGLE' });
    render(<AuthDialog />);
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'artist@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Password-A1' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'Password-A1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => {
      expect(persistPendingArtistKind).toHaveBeenCalledWith('SINGLE');
    });
  });
});
