// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithRouter } from '../../test/renderWithRouter';
import { AdminI18nView } from './AdminI18nView';

vi.mock('../../components/AdminGate', () => ({
  AdminGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('../../components/AdminNav', () => ({
  AdminPageLayout: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

describe('AdminI18nView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('keeps the nav route and shows an honest stub until the API exists', async () => {
    await renderWithRouter(<AdminI18nView />);
    expect(
      await screen.findByRole('heading', { name: 'Languages' }),
    ).toBeTruthy();
    expect(screen.getByText(/Not available yet/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'New language' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Import CSV/ })).toBeNull();
  });
});
