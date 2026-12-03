import type { Meta, StoryObj } from '@storybook/react-vite';
import type { AnnouncementClip } from '@tahti-web/api/announcements';
import { StudioChannelClipsView } from '@tahti-web/views/studio/StudioChannelClipsView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  MOCK_USERS,
  withMockAuth,
  withPageSurface,
  withTahtiRouter,
} from './_lib/decorators';
import { mockData } from './_lib/mock-data';
import { expectNoDialog, findDialog } from './_lib/play';

const meta: Meta<typeof StudioChannelClipsView> = {
  title: 'Tahti/Studio/StudioChannelClipsView',
  component: StudioChannelClipsView,
  parameters: { layout: 'fullscreen' },
  decorators: [
    withPageSurface(),
    withMockAuth(MOCK_USERS.artist),
    withTahtiRouter('/studio/channel/clips'),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

const clip = (patch: Partial<AnnouncementClip> = {}): AnnouncementClip => ({
  id: 'announcement-demo',
  title: 'Station ident',
  durationSec: 8,
  isEnabled: true,
  renderStatus: 'READY',
  isProfileBackground: false,
  contentType: 'CLIP',
  scheduleMode: 'AFTER_EVERY',
  ...patch,
});

/** Swaps `navigator.mediaDevices.getUserMedia` for the story; returns the cleanup. */
function stubMicrophone(getUserMedia: () => Promise<MediaStream>) {
  const devices = navigator.mediaDevices;
  Object.defineProperty(devices, 'getUserMedia', {
    configurable: true,
    value: getUserMedia,
  });
  return () => {
    delete (devices as { getUserMedia?: unknown }).getUserMedia;
  };
}

async function clipRow(canvasElement: HTMLElement, title: string) {
  const name = await within(canvasElement).findByText(title);
  return within(name.closest('li')!);
}

async function openRecorder(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  await canvas.findByText('Station ident');
  await userEvent.click(canvas.getByRole('button', { name: 'Record voice' }));
  const dialog = await findDialog(canvasElement, 'Record voice');
  await userEvent.click(dialog.getByRole('button', { name: 'Record voice' }));
  return dialog;
}

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole('heading', { name: 'Clips between programs' }),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Upload audio' }));
    const upload = await findDialog(canvasElement, 'Upload audio');
    await expect(upload.getAllByText(/up to 10 minutes/)).toHaveLength(2);
    await userEvent.keyboard('{Escape}');
    await expectNoDialog(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Record voice' }));
    const record = await findDialog(canvasElement, 'Record voice');
    await expect(
      record.getByRole('button', { name: 'Record voice' }),
    ).toBeInTheDocument();
  },
};

export const Empty: Story = {
  parameters: { mockData: mockData({ announcementClips: [] }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText('No announcement clips yet'),
    ).toBeVisible();
    await expect(
      canvas.getByText(/Record a station ID or upload an announcement/),
    ).toBeVisible();
  },
};

export const Active: Story = {
  parameters: {
    mockData: mockData({
      announcementClips: [clip()],
      programme: { announcementsEnabled: true },
    }),
  },
  play: async ({ canvasElement }) => {
    const row = await clipRow(canvasElement, 'Station ident');
    await expect(await row.findByText(/Enabled in rotation/)).toBeVisible();
    await expect(
      row.getByRole('switch', { name: 'Enable Station ident' }),
    ).toBeChecked();
  },
};

export const MasterPaused: Story = {
  parameters: {
    mockData: mockData({
      announcementClips: [clip()],
      programme: { announcementsEnabled: false },
    }),
  },
  play: async ({ canvasElement }) => {
    const row = await clipRow(canvasElement, 'Station ident');
    await expect(
      await row.findByText(/Paused - channel clips are off/),
    ).toBeVisible();
    await expect(row.queryByText(/Enabled in rotation/)).toBeNull();
  },
};

export const Processing: Story = {
  parameters: {
    mockData: mockData({
      announcementClips: [
        clip({
          isEnabled: false,
          renderStatus: 'PROCESSING',
          durationSec: null,
        }),
      ],
    }),
  },
  play: async ({ canvasElement }) => {
    const row = await clipRow(canvasElement, 'Station ident');
    await expect(row.getByText(/Processing/)).toBeVisible();
    await expect(
      row.getByRole('switch', { name: 'Enable Station ident' }),
    ).toBeDisabled();
    await expect(
      row.getByRole('button', { name: /Edit Station ident/ }),
    ).toBeDisabled();
  },
};

export const FailedRender: Story = {
  parameters: {
    mockData: mockData({
      announcementClips: [clip({ isEnabled: false, renderStatus: 'ERROR' })],
    }),
  },
  play: async ({ canvasElement }) => {
    const row = await clipRow(canvasElement, 'Station ident');
    await expect(row.getByText(/Render failed/)).toBeVisible();
    await expect(
      row.getByRole('switch', { name: 'Enable Station ident' }),
    ).toBeDisabled();
    await expect(
      row.getByRole('button', { name: /Edit Station ident/ }),
    ).toBeEnabled();
  },
};

export const FailedDelete: Story = {
  parameters: {
    mockData: mockData({
      announcementClips: [clip()],
      announcementClipDelete: () => {
        throw new Error('The clip could not be deleted. Try again.');
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const row = await clipRow(canvasElement, 'Station ident');
    await userEvent.click(
      row.getByRole('button', { name: /Delete Station ident/ }),
    );
    const dialog = await findDialog(canvasElement, /Station ident/);
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }));
    await expect(
      await dialog.findByText('The clip could not be deleted. Try again.'),
    ).toBeVisible();
    await expect(
      within(canvasElement).getByText('Station ident'),
    ).toBeInTheDocument();
  },
};

export const MicrophoneDenied: Story = {
  beforeEach: () =>
    stubMicrophone(() =>
      Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
    ),
  play: async ({ canvasElement }) => {
    const dialog = await openRecorder(canvasElement);
    await expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Permission denied',
    );
    await expect(
      dialog.getByRole('button', { name: 'Record voice' }),
    ).toBeEnabled();
  },
};

let microphone: MediaStream | null = null;

/**
 * Records from the real `getUserMedia`. The Storybook test browser runs with
 * a fake capture device that beeps; in the Storybook UI it asks for your
 * microphone.
 */
export const Recording: Story = {
  beforeEach: () => {
    const open = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    const restore = stubMicrophone(async () => {
      microphone = await open({ audio: true });
      return microphone;
    });
    return () => {
      restore();
      microphone?.getTracks().forEach((track) => track.stop());
      microphone = null;
    };
  },
  play: async ({ canvasElement }) => {
    const dialog = await openRecorder(canvasElement);
    const status = await dialog.findByRole('status', {}, { timeout: 10_000 });
    await expect(status).toHaveTextContent(/recording WAV/);
    await waitFor(() => expect(status).toHaveTextContent(/\d+:\d\d left/), {
      timeout: 10_000,
    });
    await expect(
      dialog.getByRole('meter', { name: 'Microphone level' }),
    ).toBeInTheDocument();
    // The fake device beeps about once a second; record past a beep.
    await waitFor(() => expect(status).toHaveTextContent(/^[2-9] s/), {
      timeout: 10_000,
    });
    await userEvent.click(
      dialog.getByRole('button', { name: 'Stop recording' }),
    );
    await expect(
      await dialog.findByLabelText(
        'Recorded voice preview',
        {},
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument();
    await expect(
      dialog.getByRole('button', { name: 'Use recording' }),
    ).toBeEnabled();
    await expect(
      microphone?.getTracks().every((track) => track.readyState === 'ended'),
    ).toBe(true);
  },
};
