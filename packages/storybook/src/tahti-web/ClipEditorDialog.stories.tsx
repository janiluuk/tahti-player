import type { Meta, StoryObj } from '@storybook/react-vite';
import { ClipEditorDialog } from '@tahti-web/components/channel-clips/ClipEditorDialog';
import { expect, fn, userEvent } from 'storybook/test';

import { mockData } from './_lib/mock-data';
import { findDialog } from './_lib/play';

const meta: Meta<typeof ClipEditorDialog> = {
  title: 'Tahti/Studio/ClipEditorDialog',
  component: ClipEditorDialog,
  args: {
    clip: {
      id: 'announcement-demo',
      title: 'Station ID',
      durationSec: 8,
      isEnabled: false,
      renderStatus: 'READY',
      contentType: 'CLIP',
    },
    programs: [
      {
        id: 'program-1',
        title: 'Evening selection',
        status: 'READY',
        durationSec: 3600,
        isFallback: true,
        fallbackOrder: 0,
      },
    ],
    onClose: fn(),
    onSaved: fn(),
  },
};
export default meta;
type Story = StoryObj<typeof meta>;
const renderingSource = {
  draftStatus: 'PROCESSING' as const,
  renderToken: 'render-1',
  draftUrl: null,
};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, 'Edit clip');
    await expect(await dialog.findByLabelText('Clip title')).toHaveValue(
      'Station ID',
    );
    await expect(
      dialog.getByText('Generate a preview to hear and save these changes.'),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Save & activate' }),
    ).toBeDisabled();
  },
};

/** A preview render in progress: on air stays as it was, saving waits. */
export const Processing: Story = {
  parameters: { mockData: mockData({ clipEditorSource: renderingSource }) },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, 'Edit clip');
    await expect(
      await dialog.findByRole('button', { name: 'Rendering preview…' }),
    ).toBeDisabled();
    await expect(
      dialog.getByText(
        'Your current on-air clip is unchanged while this preview renders.',
      ),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Save & activate' }),
    ).toBeDisabled();
  },
};

let renderChecks = 0;

/** The render fails on the first status check after it started. */
export const FailedRender: Story = {
  beforeEach: () => {
    renderChecks = 0;
  },
  parameters: {
    mockData: mockData({
      clipEditorSource: (base) => ({
        ...base,
        ...renderingSource,
        draftStatus: renderChecks++ === 0 ? 'PROCESSING' : 'ERROR',
      }),
    }),
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, 'Edit clip');
    await expect(
      await dialog.findByText(
        'The preview could not be rendered. Check the trim and try again.',
        {},
        { timeout: 10_000 },
      ),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Generate preview' }),
    ).toBeEnabled();
    await expect(
      dialog.getByRole('button', { name: 'Save & activate' }),
    ).toBeDisabled();
  },
};
export const VocalPreview: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, 'Edit clip');
    await userEvent.click(
      await dialog.findByRole('button', { name: 'Natural voice' }),
    );
    await userEvent.click(
      dialog.getByRole('button', { name: 'Generate preview' }),
    );
    await expect(
      await dialog.findByText(
        'Preview ready. Listen to Processed, then save.',
        {},
        { timeout: 10_000 },
      ),
    ).toBeVisible();
  },
};
export const MissingProgram: Story = {
  args: {
    clip: { ...meta.args!.clip!, placement: 'AFTER', targetSoundId: 'removed' },
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, 'Edit clip');
    await expect(
      await dialog.findByText('Choose a program currently in your rotation.'),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Save inactive' }),
    ).toBeDisabled();
  },
};
