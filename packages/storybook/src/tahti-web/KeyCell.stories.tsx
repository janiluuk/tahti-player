import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { BpmCell } from '@tahti-web/components/desktop-library/BpmCell';
import { KeyCell } from '@tahti-web/components/desktop-library/KeyCell';
import type { KeyNotation } from '@tahti-web/lib/musicalKey';
import { useDjPrefsStore } from '@tahti-web/stores/djPrefsStore';
import { useMixReferenceStore } from '@tahti-web/stores/mixReferenceStore';
import { usePlayerStore } from '@tahti-web/stores/playerStore';
import { expect, within } from 'storybook/test';

function withNotation(keyNotation: KeyNotation): Decorator {
  return (Story) => {
    useDjPrefsStore.setState({ keyNotation, colorCoding: false });
    return <Story />;
  };
}

const meta: Meta<typeof KeyCell> = {
  title: 'Tahti/Desktop/KeyCell',
  component: KeyCell,
  args: { value: 'Am' },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Musical: Story = {
  decorators: [withNotation('musical')],
  args: { value: '8A' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Am')).toBeVisible();
  },
};

export const Camelot: Story = {
  decorators: [withNotation('camelot')],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('8A')).toBeVisible();
  },
};

export const OpenKey: Story = {
  decorators: [withNotation('openKey')],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('1m')).toBeVisible();
  },
};

export const UnreadableKey: Story = {
  decorators: [withNotation('camelot')],
  args: { value: 'atonal' },
};

export const NoKey: Story = {
  decorators: [withNotation('camelot')],
  args: { value: null },
};

const COLOR_ROWS: Array<{ key: string; bpm: number }> = [
  { key: '8A', bpm: 124 },
  { key: '9A', bpm: 126 },
  { key: '7A', bpm: 122 },
  { key: '8B', bpm: 132 },
  { key: '2B', bpm: 150 },
  { key: '11A', bpm: 64 },
];

export const ColorCodedAgainstPlayingTrack: Story = {
  decorators: [
    (Story) => {
      useDjPrefsStore.setState({
        keyNotation: 'camelot',
        colorCoding: true,
        bpmTolerance: 6,
        halfDouble: true,
      });
      useMixReferenceStore.setState({
        known: { 'local:story-ref': { bpm: 124, musicalKey: '8A' } },
      });
      if (
        !usePlayerStore
          .getState()
          .queue.some((item) => item.id === 'local:story-ref')
      ) {
        const { play: startPlayback } = usePlayerStore.getState();
        startPlayback({
          id: 'local:story-ref',
          kind: 'sound',
          title: 'Reference',
          artist: 'DJ',
          streamUrl: 'blob:story',
          protocol: 'https',
          sourceProvider: 'local',
          durationSec: 300,
        });
      }
      return <Story />;
    },
  ],
  render: () => (
    <table className="text-sm">
      <tbody>
        {COLOR_ROWS.map((row) => (
          <tr key={row.key}>
            <td className="pr-4">
              <KeyCell value={row.key} />
            </td>
            <td className="text-right">
              <BpmCell value={row.bpm} hint="Detected tempo" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
};

ColorCodedAgainstPlayingTrack.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(
    canvas.getByText('9A').closest('[data-mix-relation]'),
  ).toHaveAttribute('data-mix-relation', 'up');
  await expect(canvas.getByText('126')).toHaveAttribute(
    'data-bpm-likeness',
    'match',
  );
  await expect(canvas.getByText('64')).toHaveAttribute(
    'data-bpm-likeness',
    'match',
  );
};
