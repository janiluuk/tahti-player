import type { Meta, StoryObj } from '@storybook/react-vite';
import type {
  NativeSoulseek,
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

export const OlderDesktopApp: Story = {
  name: 'Older desktop app (no Soulseek bridge)',
  args: { soulseek: null },
};
