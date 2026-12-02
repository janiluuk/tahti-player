// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  NativeSoulseek,
  NativeSoulseekSettings,
} from '../../lib/native-library/soulseek';
import { SoulseekAddonCard } from './SoulseekAddonCard';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const EMPTY: NativeSoulseekSettings = {
  username: '',
  listenPort: 2234,
  enabled: false,
  passwordSaved: false,
};

function fakeSoulseek(
  initial: NativeSoulseekSettings,
  testResult: Awaited<ReturnType<NativeSoulseek['testConnection']>>,
) {
  let current = initial;
  return {
    getSettings: vi.fn(async () => current),
    saveSettings: vi.fn(async (input) => {
      current = {
        username: input.username,
        listenPort: input.listenPort,
        enabled: false,
        passwordSaved: true,
      };
      return current;
    }),
    setEnabled: vi.fn(async (enabled: boolean) => {
      current = { ...current, enabled };
      return current;
    }),
    testConnection: vi.fn(async () => testResult),
  } satisfies NativeSoulseek;
}

async function openDialog(soulseek: NativeSoulseek) {
  await act(async () => {
    render(<SoulseekAddonCard soulseek={soulseek} />);
  });
  fireEvent.click(screen.getByRole('button', { name: 'Configure' }));
}

const button = (name: string) => screen.getByRole('button', { name });
const toggle = () => screen.getByRole('switch', { name: 'Enable Soulseek' });

describe('SoulseekAddonCard configure lifecycle', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('tests, then saves, then enables', async () => {
    const soulseek = fakeSoulseek(EMPTY, { ok: true });
    await openDialog(soulseek);
    fireEvent.change(screen.getByTestId('soulseek-username'), {
      target: { value: 'listener' },
    });
    fireEvent.change(screen.getByTestId('soulseek-password'), {
      target: { value: 'hunter2' },
    });
    expect(button('Save')).toBeDisabled();
    expect(toggle()).toBeDisabled();

    await act(async () => {
      fireEvent.click(button('Test connection'));
    });
    expect(soulseek.testConnection).toHaveBeenCalledWith({
      username: 'listener',
      password: 'hunter2',
    });
    expect(
      screen.getByText('Signed in to the Soulseek server.'),
    ).toBeInTheDocument();
    expect(toggle()).toBeDisabled();

    await act(async () => {
      fireEvent.click(button('Save'));
    });
    expect(soulseek.saveSettings).toHaveBeenCalledWith({
      username: 'listener',
      password: 'hunter2',
      listenPort: 2234,
    });
    expect(toggle()).not.toBeDisabled();

    await act(async () => {
      fireEvent.click(toggle());
    });
    expect(soulseek.setEnabled).toHaveBeenCalledWith(true);
    expect(toggle()).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps Save blocked and shows the reason when the test fails', async () => {
    const soulseek = fakeSoulseek(EMPTY, {
      ok: false,
      error: 'invalid-password',
    });
    await openDialog(soulseek);
    fireEvent.change(screen.getByTestId('soulseek-username'), {
      target: { value: 'listener' },
    });
    fireEvent.change(screen.getByTestId('soulseek-password'), {
      target: { value: 'wrong' },
    });
    await act(async () => {
      fireEvent.click(button('Test connection'));
    });
    expect(
      screen.getByText('Wrong password for this Soulseek username.'),
    ).toBeInTheDocument();
    expect(button('Save')).toBeDisabled();
  });

  it('asks for a new test after an edit', async () => {
    const soulseek = fakeSoulseek(EMPTY, { ok: true });
    await openDialog(soulseek);
    fireEvent.change(screen.getByTestId('soulseek-username'), {
      target: { value: 'listener' },
    });
    fireEvent.change(screen.getByTestId('soulseek-password'), {
      target: { value: 'hunter2' },
    });
    await act(async () => {
      fireEvent.click(button('Test connection'));
    });
    expect(button('Save')).not.toBeDisabled();
    fireEvent.change(screen.getByTestId('soulseek-listen-port'), {
      target: { value: '50000' },
    });
    expect(button('Save')).toBeDisabled();
  });

  it('tests saved settings with the keychain password before enabling', async () => {
    const soulseek = fakeSoulseek(
      {
        username: 'listener',
        listenPort: 2234,
        enabled: false,
        passwordSaved: true,
      },
      { ok: true },
    );
    await act(async () => {
      render(<SoulseekAddonCard soulseek={soulseek} />);
    });
    fireEvent.click(button('Configure Soulseek'));
    expect(toggle()).toBeDisabled();
    await act(async () => {
      fireEvent.click(button('Test connection'));
    });
    expect(soulseek.testConnection).toHaveBeenCalledWith({
      username: 'listener',
      password: null,
    });
    expect(toggle()).not.toBeDisabled();
  });

  it('explains when the desktop app has no Soulseek support', async () => {
    await act(async () => {
      render(<SoulseekAddonCard soulseek={null} />);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Configure' }));
    expect(
      screen.getByText(/cannot connect to Soulseek yet/),
    ).toBeInTheDocument();
  });
});
