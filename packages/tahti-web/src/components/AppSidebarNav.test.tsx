// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../stores/authStore';
import { renderWithRouter } from '../test/renderWithRouter';
import { AppSidebarNav } from './AppSidebarNav';

vi.mock('../hooks/useStripeConfigured', () => ({
  useStripeConfigured: () => false,
}));

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null, profileLoaded: false });
});

describe('AppSidebarNav', () => {
  it('offers no Admin or Co-op entry to a signed-out visitor', async () => {
    useAuthStore.setState({ user: null, hydrated: true });
    await renderWithRouter(<AppSidebarNav compact={false} />);

    expect(screen.getByRole('link', { name: 'Listen' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Chat' })).toHaveAttribute(
      'href',
      '/chat',
    );
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();
    expect(screen.queryByText('Admin')).toBeNull();
    expect(screen.getByRole('link', { name: 'Studio' })).toHaveAttribute(
      'href',
      '/studio',
    );
  });

  it('lists Admin for a board member', async () => {
    useAuthStore.setState({
      user: {
        id: 'b1',
        email: '',
        username: 'board',
        displayName: 'Board',
        role: 'BOARD',
        isBoard: true,
        isMember: true,
      },
      profileLoaded: true,
      hydrated: true,
    });
    await renderWithRouter(<AppSidebarNav compact={false} />);

    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute(
      'href',
      '/admin',
    );
  });
});
