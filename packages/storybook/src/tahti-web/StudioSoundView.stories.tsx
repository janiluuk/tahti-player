import type { Meta, StoryObj } from '@storybook/react-vite';
import { StudioSoundView } from '@tahti-web/views/studio/StudioSoundView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  EDIT_SOUND,
  FAILED_LEGACY_SOUND,
  FAILED_SOUND,
  PROCESSING_SOUND,
  seedStudioSounds,
  withToaster,
} from './_fixtures/track-release';
import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';
import { findToast } from './_lib/play';

const PRIVATE_UPLOAD = {
  ...EDIT_SOUND,
  id: 'story-private-upload',
  title: 'Final mix v3',
  isPublic: false,
  isFallback: false,
};

const meta: Meta<typeof StudioSoundView> = {
  title: 'Tahti/Studio/StudioSoundView',
  component: StudioSoundView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Studio → Music → one sound: header with quick edits, a processing notice while the file transcodes, the failure alert (with Retry processing when the API supports it), then Details, Playlists and Insights tabs.',
      },
    },
  },
  beforeEach: seedStudioSounds([
    EDIT_SOUND,
    FAILED_SOUND,
    FAILED_LEGACY_SOUND,
    PROCESSING_SOUND,
    PRIVATE_UPLOAD,
  ]),
  decorators: [withToaster(), withMockAuth(MOCK_USERS.artist)],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {
  args: { id: EDIT_SOUND.id },
  decorators: [withTahtiRouter(`/studio/sounds/${EDIT_SOUND.id}`)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('tab', { name: 'Insights' });
    await expect(canvas.queryByRole('tab', { name: 'Details' })).toBeNull();
    await expect(
      canvas.getByRole('button', { name: 'Edit details' }),
    ).toHaveAttribute('aria-pressed', 'false');
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(canvas.queryByText(/Processing failed/)).toBeNull();
  },
};

export const Editing: Story = {
  args: { id: EDIT_SOUND.id },
  decorators: [withTahtiRouter(`/studio/sounds/${EDIT_SOUND.id}?edit=true`)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('tab', { name: 'Details' });
    await expect(
      canvas.getByRole('button', { name: 'Done editing' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(canvas.queryByText(/Processing failed/)).toBeNull();
  },
};

export const StillProcessing: Story = {
  args: { id: PROCESSING_SOUND.id },
  decorators: [withTahtiRouter(`/studio/sounds/${PROCESSING_SOUND.id}`)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvas.getByText(/Still processing/)).toBeVisible(),
    );
    await expect(canvas.getByTestId('track-processing')).toHaveTextContent(
      'Processing',
    );
  },
};

// The failure alert shows the reason; Retry processing re-queues the file
// and the page switches to the "still processing" notice.
export const ProcessingFailed: Story = {
  args: { id: FAILED_SOUND.id },
  decorators: [withTahtiRouter(`/studio/sounds/${FAILED_SOUND.id}`)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByText(`Processing failed: ${FAILED_SOUND.processingError}`),
      ).toBeVisible(),
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Retry processing' }),
    );
    await findToast(canvasElement, `Processing "${FAILED_SOUND.title}" again`);
    await waitFor(() =>
      expect(canvas.getByText(/Still processing/)).toBeVisible(),
    );
    await expect(canvas.queryByText(/^Processing failed/)).toBeNull();
  },
};

// An API without `processingError` has no retry route either.
export const ProcessingFailedNoRetry: Story = {
  args: { id: FAILED_LEGACY_SOUND.id },
  decorators: [withTahtiRouter(`/studio/sounds/${FAILED_LEGACY_SOUND.id}`)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByText('Processing failed for this file.'),
      ).toBeVisible(),
    );
    await expect(
      canvas.queryByRole('button', { name: 'Retry processing' }),
    ).toBeNull();
  },
};

// Landing right after an upload: the page says the new track is public and
// will play once processed, with Copy track link as the first next step.
export const JustUploadedPublic: Story = {
  args: { id: PROCESSING_SOUND.id },
  decorators: [
    withTahtiRouter(
      `/studio/sounds/${PROCESSING_SOUND.id}?edit=true&uploaded=true`,
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = await canvas.findByTestId('uploaded-next-steps');
    await expect(card).toHaveTextContent('Your track is public');
    await expect(card).toHaveTextContent(
      /goes live as soon as processing finishes/,
    );
    await expect(
      within(card).getByRole('button', { name: 'Copy track link' }),
    ).toBeVisible();
    await expect(canvas.queryByTestId('sound-visibility-chip')).toBeNull();
    await userEvent.click(
      within(card).getByRole('button', { name: 'Dismiss' }),
    );
    await waitFor(() =>
      expect(canvas.queryByTestId('uploaded-next-steps')).toBeNull(),
    );
  },
};

export const JustUploadedPrivate: Story = {
  args: { id: PRIVATE_UPLOAD.id },
  decorators: [
    withTahtiRouter(
      `/studio/sounds/${PRIVATE_UPLOAD.id}?edit=true&uploaded=true`,
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = await canvas.findByTestId('uploaded-next-steps');
    await expect(card).toHaveTextContent('Your track is private');
    await expect(
      within(card).queryByRole('button', { name: 'Copy track link' }),
    ).toBeNull();
    const chip = canvas.getByTestId('sound-visibility-chip');
    await expect(chip).toHaveTextContent('Private');
    await expect(
      canvas.getByTestId('entity-social-header-subtitle'),
    ).toContainElement(chip);
  },
};
