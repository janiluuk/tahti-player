import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { isDesktopApp } from '../lib/desktopApp';
import { DesktopOfflineBanner } from './DesktopOfflineBanner';

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    createLink:
      () =>
      ({ children, to }: { children?: React.ReactNode; to?: string }) => (
        <a href={to}>{children}</a>
      ),
  };
});

vi.mock('../lib/desktopApp', () => ({
  isDesktopApp: vi.fn(() => true),
}));

vi.mock('../lib/nativeLibrary', () => ({
  getNativeLibrary: vi.fn(() => ({ list: vi.fn() })),
}));

function setNavigatorOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value,
  });
}

describe('DesktopOfflineBanner', () => {
  afterEach(() => {
    setNavigatorOnline(true);
    vi.mocked(isDesktopApp).mockReturnValue(true);
  });

  it('stays hidden when online', () => {
    setNavigatorOnline(true);
    render(<DesktopOfflineBanner />);
    expect(screen.queryByTestId('desktop-offline-banner')).toBeNull();
  });

  it('appears when offline in the desktop app with a link to local files', () => {
    setNavigatorOnline(true);
    render(<DesktopOfflineBanner />);
    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByTestId('desktop-offline-banner')).toBeTruthy();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/library/files');
  });

  it('shows a web offline notice without local-files link in a regular browser', () => {
    vi.mocked(isDesktopApp).mockReturnValue(false);
    setNavigatorOnline(false);
    render(<DesktopOfflineBanner />);
    const banner = screen.getByTestId('desktop-offline-banner');
    expect(banner).toHaveTextContent(/offline/i);
    expect(screen.queryByRole('link')).toBeNull();

    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.queryByTestId('desktop-offline-banner')).toBeNull();
  });
});
