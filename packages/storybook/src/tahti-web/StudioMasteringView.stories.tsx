import type { Meta, StoryObj } from '@storybook/react-vite';
import { StudioMasteringView } from '@tahti-web/views/studio/StudioMasteringView';
import { expect, userEvent, within } from 'storybook/test';

import {
  MOCK_USERS,
  withMockAuth,
  withPageSurface,
  withTahtiRouter,
} from './_lib/decorators';
import { expectVisible } from './_lib/play';

const meta: Meta<typeof StudioMasteringView> = {
  title: 'Tahti/Studio/StudioMasteringView',
  component: StudioMasteringView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Reference mastering for one sound (`/studio/mastering/$id`): upload a commercially mastered reference and Matchering masters the track to it on the server. The result is compared with the original side by side (A/B, same position) and becomes a new version only when saved. Links back to Tracks, the metadata form and the audio editor.',
      },
    },
  },
  args: { soundId: 'arch-mock-1' },
  decorators: [
    withTahtiRouter('/studio/mastering/arch-mock-1'),
    withMockAuth(MOCK_USERS.artist),
    withPageSurface(),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const NoReferenceYet: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole('heading', { name: 'Reference mastering' }),
    ).toBeVisible();
    await expectVisible(await canvas.findByText('Northern Lights — Live Set'));
    await expect(
      canvas.getByText(/Matchering matches this track's loudness and tone/),
    ).toBeVisible();
    await expect(
      canvas.getByText(
        'A commercially mastered track (or any reference) you want this track to sound like.',
      ),
    ).toBeVisible();
    await expect(
      canvas.getByText('Drop an audio file, or browse for one.'),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Match to reference' }),
    ).toBeDisabled();
    await expect(canvas.getByRole('link', { name: /Tracks/ })).toHaveAttribute(
      'href',
      '/studio/sounds',
    );
    await expect(
      canvas.getByRole('link', { name: 'Audio editor' }),
    ).toHaveAttribute('href', '/studio/sounds/arch-mock-1/editor');
    await expect(canvas.getByRole('link', { name: 'Metadata' })).toBeVisible();
  },
};

export const CompareBeforeSaving: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('Northern Lights — Live Set');
    const input = canvasElement.querySelector('input[type="file"]');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('no file input');
    }
    await userEvent.upload(
      input,
      new File(['x'], 'Reference.wav', { type: 'audio/wav' }),
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Match to reference' }),
    );
    await expect(
      await canvas.findByTestId('ab-compare', undefined, { timeout: 10_000 }),
    ).toBeVisible();
    await expect(canvas.getByRole('tab', { name: 'Compare' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(canvas.getByTestId('ab-compare-wave-b')).toBeVisible();
    await expect(canvas.getByTestId('ab-compare-a')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(canvas.getByTestId('ab-compare-b'));
    await expect(canvas.getByTestId('ab-compare-b')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Save as a new version' }),
    );
    await expect(
      await canvas.findByText('Saved as a new version.'),
    ).toBeVisible();
  },
};
