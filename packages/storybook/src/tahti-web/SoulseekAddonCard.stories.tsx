import type { Meta, StoryObj } from '@storybook/react-vite';
import type {
  NativeSoulseek,
  NativeSoulseekDownloadProgress,
  NativeSoulseekSearchResult,
  NativeSoulseekSettings,
} from '@tahti-web/lib/native-library/soulseek';
import { SoulseekAddonCard } from '@tahti-web/plugins/soulseek/SoulseekAddonCard';
import { expect, userEvent } from 'storybook/test';

import { findDialog } from './_lib/play';

function fakeSoulseek(
  initial: NativeSoulseekSettings,
  test: Awaited<ReturnType<NativeSoulseek['testConnection']>>,
): NativeSoulseek {
  let current = initial;
  return {
    getSettings: async () => current,
    saveSettings: async (input) => {
      current = {
        username: input.username,
        listenPort: input.listenPort,
        enabled: false,
        passwordSaved: true,
      };
      return current;
    },
    setEnabled: async (enabled) => {
      current = { ...current, enabled };
      return current;
    },
    testConnection: async () => test,
  };
}

const EMPTY: NativeSoulseekSettings = {
  username: '',
  listenPort: 2234,
  enabled: false,
  passwordSaved: false,
};

/**
 * Desktop-only Import add-on. Configure is host-rendered: settings → Test
 * connection → Save, then Enable. The desktop app signs in to the Soulseek
 * server itself; the stories use an in-memory bridge.
 */
const meta: Meta<typeof SoulseekAddonCard> = {
  title: 'Tahti/Add-ons/SoulseekAddonCard',
  component: SoulseekAddonCard,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const NotConfigured: Story = {
  args: { soulseek: fakeSoulseek(EMPTY, { ok: true }) },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Configure' }),
    );
    const dialog = await findDialog(canvasElement, 'Configure Soulseek');
    await userEvent.type(dialog.getByTestId('soulseek-username'), 'listener');
    await userEvent.type(dialog.getByTestId('soulseek-password'), 'hunter2');
    const save = dialog.getByRole('button', { name: 'Save' });
    await expect(save).toBeDisabled();
    await userEvent.click(
      dialog.getByRole('button', { name: 'Test connection' }),
    );
    await expect(
      await dialog.findByText('Signed in to the Soulseek server.'),
    ).toBeVisible();
    await expect(save).toBeEnabled();
  },
};

export const WrongPassword: Story = {
  args: {
    soulseek: fakeSoulseek(
      { ...EMPTY, username: 'listener', passwordSaved: true },
      { ok: false, error: 'invalid-password' },
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Configure Soulseek' }),
    );
    const dialog = await findDialog(canvasElement, 'Configure Soulseek');
    await userEvent.click(
      dialog.getByRole('button', { name: 'Test connection' }),
    );
    await expect(
      await dialog.findByText('Wrong password for this Soulseek username.'),
    ).toBeVisible();
  },
};

export const Enabled: Story = {
  args: {
    soulseek: fakeSoulseek(
      {
        username: 'listener',
        listenPort: 2234,
        enabled: true,
        passwordSaved: true,
      },
      { ok: true },
    ),
  },
};

const FOUND: NativeSoulseekSearchResult[] = [
  {
    username: 'alice',
    filename: '@@music\\Artist\\Album\\01 Opening.flac',
    size: 31_457_280,
    bitrate: 1411,
    duration: 245,
    freeSlot: true,
    speed: 5_000_000,
    queue: 0,
  },
  {
    username: 'bob',
    filename: '@@share\\mp3\\Artist - Opening.mp3',
    size: 9_437_184,
    bitrate: 320,
    duration: 245,
    freeSlot: false,
    speed: 800_000,
    queue: 4,
  },
];

function searchingSoulseek(): NativeSoulseek {
  let progress: ((value: NativeSoulseekDownloadProgress) => void) | null = null;
  return {
    ...fakeSoulseek(
      {
        username: 'listener',
        listenPort: 2234,
        enabled: true,
        passwordSaved: true,
      },
      { ok: true },
    ),
    search: async () => FOUND,
    download: (input) =>
      new Promise(() => {
        setTimeout(
          () =>
            progress?.({
              id: input.id,
              received: 12_000_000,
              total: 31_457_280,
            }),
          50,
        );
      }),
    cancelDownload: async () => {},
    onDownloadProgress: (listener) => {
      progress = listener;
      return () => {
        progress = null;
      };
    },
  };
}

/** Search, then a download in progress (the bridge never finishes it). */
export const SearchAndDownload: Story = {
  args: { soulseek: searchingSoulseek() },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Search Soulseek' }),
    );
    const dialog = await findDialog(canvasElement, 'Search Soulseek');
    await userEvent.type(dialog.getByTestId('soulseek-query'), 'opening');
    await userEvent.click(dialog.getByRole('button', { name: 'Search' }));
    await expect(await dialog.findByText('01 Opening.flac')).toBeVisible();
    await userEvent.click(
      dialog.getByRole('button', { name: 'Download 01 Opening.flac' }),
    );
    await expect(await dialog.findByText('38%')).toBeVisible();
  },
};

export const OlderDesktopApp: Story = {
  name: 'Older desktop app (no Soulseek bridge)',
  args: { soulseek: null },
};
