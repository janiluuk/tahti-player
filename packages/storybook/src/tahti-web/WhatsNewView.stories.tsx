import type { Meta, StoryObj } from '@storybook/react-vite';
import { RELEASE_NOTES } from '@tahti-web/content/releaseNotes';
import { formatReleasePeriod } from '@tahti-web/lib/releasePeriod';
import { WhatsNewView } from '@tahti-web/views/WhatsNewView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withMockAuth, withTahtiRouter } from './_lib/decorators';
import { findDialog } from './_lib/play';

const latest = RELEASE_NOTES[0]!;
const latestPeriod =
  formatReleasePeriod(latest.period, 'en-US')?.text ?? latest.period;
const latestHighlight = latest.sections[0]!.highlights[0]!;

const meta: Meta<typeof WhatsNewView> = {
  title: 'Tahti/App/WhatsNewView',
  component: WhatsNewView,
  parameters: { layout: 'fullscreen' },
  decorators: [withTahtiRouter('/whats-new'), withMockAuth()],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <WhatsNewView />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole('heading', { name: "What's New" })).toBeVisible(),
    );
    const period = await canvas.findByText(latestPeriod, { exact: false });
    await waitFor(() => expect(period).toBeVisible());
    const openFull = canvas.queryByRole('button', {
      name: `Read full update for ${latestPeriod}`,
    });
    if (openFull) {
      await userEvent.click(openFull);
      const dialog = await findDialog(canvasElement);
      await expect(dialog.getByText(latestHighlight)).toBeVisible();
      return;
    }
    await expect(canvas.getByText(latestHighlight)).toBeVisible();
  },
};
