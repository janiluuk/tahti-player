import type { Meta, StoryObj } from '@storybook/react-vite';
import { TrackAuditDialog } from '@tahti-web/views/studio/sound/audit/TrackAuditDialog';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { encodeWavPcm16 } from './_lib/wav';

const RATE = 44100;

function quietTrackWithSilence(): string {
  const lead = 2 * RATE;
  const body = 4 * RATE;
  const length = lead + body + RATE;
  const left = new Float64Array(length);
  for (let i = 0; i < body; i++) {
    const t = i / RATE;
    left[lead + i] =
      0.05 * Math.sin(2 * Math.PI * 220 * t) * (0.6 + 0.4 * Math.sin(t * 3));
  }
  const wav = encodeWavPcm16({ left, right: left.slice() }, RATE);
  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}

function clippingTrack(): string {
  const length = 6 * RATE;
  const left = new Float64Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const fade = Math.min(1, i / RATE, (length - i) / RATE);
    left[i] = Math.max(
      -1,
      Math.min(1, 1.6 * fade * Math.sin(2 * Math.PI * 110 * t)),
    );
  }
  const wav = encodeWavPcm16({ left, right: left.slice() }, RATE);
  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}

const meta: Meta<typeof TrackAuditDialog> = {
  title: 'Tahti/Studio/TrackAuditDialog',
  component: TrackAuditDialog,
  parameters: { layout: 'fullscreen' },
  args: {
    isOpen: true,
    onClose: fn(),
    onApply: fn(),
    applying: false,
    loadSource: () => Promise.resolve(quietTrackWithSilence()),
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const QuietTrackWithSilence: Story = {
  name: 'Audit a quiet track, compare A/B and apply',
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const issues = await body.findByTestId(
      'track-audit-issues',
      {},
      { timeout: 15000 },
    );
    await expect(
      within(issues).getByText(/Quieter than most streaming music/),
    ).toBeInTheDocument();
    await expect(
      within(issues).getByText(/silence before the music starts/),
    ).toBeInTheDocument();
    await waitFor(
      () => expect(body.getByTestId('track-audit-wave-b')).toBeInTheDocument(),
      { timeout: 15000 },
    );
    await expect(body.getByTestId('track-audit-numbers')).toHaveTextContent(
      /→ −14|→ -14|→ −13|→ -13/,
    );
    await userEvent.click(body.getByRole('radio', { name: 'Polished' }));
    await userEvent.click(body.getByTestId('track-audit-apply'));
    await expect(args.onApply).toHaveBeenCalled();
    const [fixes] = (args.onApply as ReturnType<typeof fn>).mock.calls[0]!;
    await expect([...(fixes as Set<string>)]).toEqual(
      expect.arrayContaining(['normalize', 'trim']),
    );
  },
};

export const HeavyClipping: Story = {
  name: 'Warn about a track that clips a lot',
  args: { loadSource: () => Promise.resolve(clippingTrack()) },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const warning = await body.findByTestId(
      'track-audit-heavy-clipping',
      {},
      { timeout: 15000 },
    );
    await expect(warning).toHaveTextContent('This track clips a lot');
    await expect(
      body.getByTestId('track-audit-metric-clipped').nextElementSibling,
    ).toHaveTextContent('Fix');
  },
};

export const Loading: Story = {
  args: { loadSource: () => new Promise<string>(() => undefined) },
};

export const CannotLoad: Story = {
  args: {
    loadSource: () =>
      Promise.reject(new Error('Could not load the track audio')),
  },
};
