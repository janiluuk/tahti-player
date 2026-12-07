import type { Meta, StoryObj } from '@storybook/react-vite';
import { clearEmbedThumbnailCache } from '@tahti-web/lib/embedThumbnail';
import { usePlayerStore } from '@tahti-web/stores/playerStore';
import { StudioSoundsView } from '@tahti-web/views/studio/StudioSoundsView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  FAILED_LEGACY_SOUND,
  FAILED_SOUND,
  PROCESSING_SOUND,
  seedStudioSounds,
  withToaster,
} from './_fixtures/track-release';
import { withMockAuth, withTahtiRouter } from './_lib/decorators';
import { findToast, pickTrackView, withinBody } from './_lib/play';

const meta: Meta<typeof StudioSoundsView> = {
  title: 'Tahti/Studio/StudioSoundsView',
  component: StudioSoundsView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Artist tracks at Studio → Music → Tracks. Upload and Import sit in the header with the rest in a ⋯ menu; one list with a Types multiselect (default: all).',
      },
    },
  },
  decorators: [
    withToaster(),
    withTahtiRouter('/studio/sounds'),
    withMockAuth(),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** One noun: the Music sub-tab, page heading, count and panel tab all say
 * Tracks. */
export const Sounds: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole('heading', { name: 'Tracks', level: 1 }),
    ).toBeVisible();
    await expect(canvas.getByRole('tab', { name: 'Tracks' })).toBeVisible();
    await expect(canvas.getByRole('tab', { name: 'Embeds' })).toBeVisible();
    await waitFor(() =>
      expect(canvas.getByTestId('sounds-stats-pills')).toBeVisible(),
    );
    await expect(canvas.getAllByText(/^\d+ tracks?$/)).toHaveLength(1);
  },
};

/** One header: Upload is the primary action beside Import, and cover
 * backfill and track order wait in the ⋯ menu. */
export const HeaderActions: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const actions = await canvas.findByTestId('studio-sounds-actions');
    await expect(
      within(actions).getByRole('button', { name: 'Upload' }),
    ).toBeVisible();
    await expect(
      within(actions).getByRole('button', { name: 'Import' }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Fill missing covers' }),
    ).toBeNull();
    await userEvent.click(
      within(actions).getByRole('button', { name: 'More track actions' }),
    );
    const body = withinBody(canvasElement);
    await waitFor(() =>
      expect(
        body.getByRole('button', { name: 'Order on your profile' }),
      ).toBeVisible(),
    );
  },
};

export const EmbedsTab: Story = {
  decorators: [withTahtiRouter('/studio/sounds?tab=embeds')],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: 'Embeds' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(canvas.getByTestId('sounds-panel-embeds')).toBeVisible();
  },
};

/** Search, Types multiselect, Sort by, sort order and Track size share the
 * filter bar; the size picked there drives the list below. */
export const FilterRow: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = await canvas.findByRole('searchbox', {
      name: 'Search tracks',
    });
    await waitFor(() =>
      expect(canvas.getByTestId('ambient-track-list')).toBeVisible(),
    );
    const filters = canvas.getByTestId('sound-filters');
    const inFilters = within(filters);
    await expect(
      search.closest('[data-testid="sound-filters"]'),
    ).not.toBeNull();
    await expect(
      inFilters.getByRole('button', { name: /^Type/ }),
    ).toBeVisible();
    await expect(canvas.queryByTestId('sound-type-tabs')).toBeNull();
    await expect(
      inFilters.getByRole('button', { name: /^Sort by/ }),
    ).toBeVisible();
    await expect(
      inFilters.getByRole('button', { name: /^Sort order/ }),
    ).toBeVisible();
    await expect(
      inFilters.getByRole('button', { name: /^Track size/ }),
    ).toBeVisible();
    const sortSize = within(canvas.getByTestId('sound-sort-size'));
    const sortControls = [
      sortSize.getByRole('button', { name: /^Sort by/ }),
      sortSize.getByRole('button', { name: /^Sort order/ }),
      sortSize.getByRole('button', { name: /^Track size/ }),
    ].map((control) => {
      const box = control.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    for (const center of sortControls) {
      await expect(Math.abs(center - sortControls[0])).toBeLessThan(4);
    }
    await expect(canvas.queryByTestId('ambient-track-list-toolbar')).toBeNull();

    await pickTrackView(canvasElement, 'Small');
    await waitFor(() =>
      expect(canvas.getByTestId('ambient-track-list')).toHaveAttribute(
        'data-density',
        'dense',
      ),
    );
  },
};

/** Rows with cover art get a dominant-color ambient wash (library Sounds polish). */
export const AmbientCovers: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = await canvas.findByRole('link', {
      name: 'Northern Lights — Live Set',
    });
    const rowEl = link.closest('[data-testid="ambient-track-row"]');
    await expect(rowEl).toBeTruthy();
    await waitFor(() => {
      const bg = rowEl!.getAttribute('style') ?? '';
      expect(bg).toMatch(/linear-gradient|radial-gradient|background/i);
    });
  },
};

/** Hearthis embeds live under the Sounds → Embeds panel tab. */
export const HearthisRowEmbed: Story = {
  decorators: [withTahtiRouter('/studio/sounds?tab=embeds')],
  beforeEach: () => {
    usePlayerStore.setState({ currentId: null, status: 'idle', queue: [] });
    return () => {
      usePlayerStore.setState({ currentId: null, status: 'idle', queue: [] });
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const panel = await canvas.findByTestId('sounds-panel-embeds');
    await expect(canvas.getByRole('tab', { name: 'Embeds' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await within(panel).findByRole('button', {
      name: 'Play Imported from hearthis.at on hearthis.at',
    });
    await userEvent.click(
      within(panel).getByRole('button', {
        name: 'Play Imported from hearthis.at on hearthis.at',
      }),
    );
    await expect(within(panel).queryByTestId('hearthis-row-embed')).toBeNull();
    await expect(
      within(panel).getByRole('button', {
        name: 'Play Imported from hearthis.at on hearthis.at',
      }),
    ).toBeVisible();
  },
};

const SOFT_COVER = '/mock/dj-moonlight/cover-moonlight-drive.svg';

/** An Embeds row with no stored cover asks the Tahti thumbnail proxy (mocked) and shows that artwork. */
export const EmbedSoftFill: Story = {
  decorators: [withTahtiRouter('/studio/sounds?tab=embeds')],
  beforeEach: () => {
    clearEmbedThumbnailCache();
    return () => {
      clearEmbedThumbnailCache();
    };
  },
  play: async ({ canvasElement }) => {
    const panel = await within(canvasElement).findByTestId(
      'sounds-panel-embeds',
    );
    const play = await within(panel).findByRole('button', {
      name: 'Play Coverless night drive on Mixcloud',
    });
    await waitFor(() => {
      expect(play.querySelector('img')).toHaveAttribute('src', SOFT_COVER);
    });
  },
};

/** Type filter set to Clip (URL `?contentType=CLIP` in the live app). */
export const ClipFilter: Story = {};

/** The ambient list row for the sound titled `title`. */
function row(canvasElement: HTMLElement, title: string) {
  const link = within(canvasElement).getByRole('link', { name: title });
  const host =
    link.closest('[data-testid="ambient-track-row"]') ?? link.closest('li');
  return within(host as HTMLElement);
}

// Rows for an upload that failed processing (with the reason and a Retry
// button), one that failed on an API without retry, and one still
// processing. Retry re-queues the file; the row shows TrackProcessing again.
export const ProcessingFailed: Story = {
  beforeEach: seedStudioSounds([
    FAILED_SOUND,
    FAILED_LEGACY_SOUND,
    PROCESSING_SOUND,
  ]),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('link', { name: FAILED_SOUND.title });

    const failed = row(canvasElement, FAILED_SOUND.title);
    await expect(failed.getAllByText(/^Processing failed/)[0]).toBeVisible();
    await expect(failed.getByTestId('sound-status-pill')).toHaveAttribute(
      'data-status',
      'failed',
    );
    await expect(failed.getByText(FAILED_SOUND.processingError!)).toBeVisible();

    const legacy = row(canvasElement, FAILED_LEGACY_SOUND.title);
    await expect(legacy.getAllByText(/^Processing failed/)[0]).toBeVisible();
    await expect(legacy.queryByRole('button', { name: /^Retry/ })).toBeNull();

    await expect(
      row(canvasElement, PROCESSING_SOUND.title).getByTestId(
        'track-processing',
      ),
    ).toHaveTextContent('Processing');

    await userEvent.click(
      failed.getByRole('button', {
        name: `Retry processing ${FAILED_SOUND.title}`,
      }),
    );
    await findToast(canvasElement, `Processing "${FAILED_SOUND.title}" again`);
    await waitFor(() =>
      expect(
        row(canvasElement, FAILED_SOUND.title).getByTestId('track-processing'),
      ).toHaveTextContent('Processing'),
    );
    await expect(
      canvas.queryByRole('button', {
        name: `Retry processing ${FAILED_SOUND.title}`,
      }),
    ).toBeNull();
  },
};
