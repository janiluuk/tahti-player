import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchOAuthProviders } from '../api/oauth';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { AuthDialog } from './AuthDialog';
import { resetOAuthProvidersForTests } from './OAuthSignInButtons';

vi.mock('../api/oauth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/oauth')>()),
  fetchOAuthProviders: vi.fn(),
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
    });
  });

  it('starts on the account type the opener asked for', () => {
    useAuthModalStore.getState().open('join', { joinKind: 'LISTENER' });
    render(<AuthDialog />);
    expect(screen.getByLabelText('Display name')).toBeInTheDocument();
  });

  it('keeps the artist default without a preselect', () => {
    useAuthModalStore.getState().open('join');
    render(<AuthDialog />);
    expect(screen.getByLabelText('Artist name')).toBeInTheDocument();
  });
});
