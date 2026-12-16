// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../../api/integrations';
import { IntegrationsPanel } from './IntegrationsPanel';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('IntegrationsPanel in the web app', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('keeps listener controls usable when status cannot be loaded', async () => {
    const fetch = vi
      .spyOn(api, 'fetchMeIntegrations')
      .mockRejectedValue(new Error('Service unavailable'));
    render(<IntegrationsPanel />);

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByText("Couldn't load integrations")).toBeNull();
    expect(screen.queryByText('Desktop app')).toBeNull();
    expect(
      screen.getByRole('switch', { name: 'Last.fm scrobbling' }),
    ).toBeEnabled();
  });
});

describe('IntegrationsPanel in the desktop app', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    globalThis.__TAHTI_NATIVE_DIAGNOSTICS__ = undefined;
  });

  it('copies diagnostics with the startup log for a bug report', async () => {
    vi.spyOn(api, 'fetchMeIntegrations').mockResolvedValue(undefined as never);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    globalThis.__TAHTI_NATIVE_DIAGNOSTICS__ = {
      startupLogs: () =>
        Promise.resolve([
          {
            timestamp: '2026-12-16T03:00:00Z',
            level: 'error',
            message: 'Keychain unavailable',
          },
        ]),
      isFlatpak: () => Promise.resolve(false),
    };
    render(<IntegrationsPanel />);

    expect(screen.getByText('Desktop app')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy diagnostics' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    const report = writeText.mock.calls[0]![0] as string;
    expect(report).toContain('Flatpak: no');
    expect(report).toContain('ERROR Keychain unavailable');
    expect(toast.success).toHaveBeenCalledWith('Diagnostics copied');
  });
});
