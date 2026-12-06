import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AmbientTrackList,
  type AmbientTrackListItem,
} from '@tahti-web/components/AmbientTrackList';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button, Input, Select } from '@tahti-player/ui';

import { stubPhoneViewport } from './_lib/phone';
import { pickTrackView, withinBody } from './_lib/play';
import { mockAmbientPeaks } from './mockAmbientPeaks';

const COVER_A = '/mock/northern-lights/cover-first-light.svg';
const COVER_B = '/mock/dj-moonlight/cover-after-hours.svg';
const COVER_C = '/mock/northern-lights/cover-polar-static.svg';

const ITEMS: AmbientTrackListItem[] = [
  {
    id: '1',
    trackId: 'story-1',
    title: 'Moody Electronica vol. 40',
    artist: 'Yaniho',
    coverUrl: COVER_A,
    genreLabel: 'Progressive House',
    durationLabel: '46:03',
    durationSec: 2763,
    peaks: mockAmbientPeaks(1, 4096),
    progress: 0.22,
    ambientRgb: [72, 48, 140],
    actions: (
      <>
        <Button size="sm" variant="text">
          Like
        </Button>
        <Button size="sm" variant="text">
          Add
        </Button>
      </>
    ),
  },
  {
    id: '2',
    trackId: 'story-2',
    title: 'Diamond Dust',
    artist: 'Yaniho',
    coverUrl: COVER_B,
    genreLabel: 'Deep House',
    durationLabel: '6:11',
    durationSec: 371,
    peaks: mockAmbientPeaks(2, 4096),
    progress: 0.05,
    ambientRgb: [160, 40, 90],
    actions: (
      <Button size="sm" variant="text">
        Add
      </Button>
    ),
  },
  {
    id: '3',
    trackId: 'story-3',
    title: 'Polar Static',
    artist: 'Northern Lights',
    coverUrl: COVER_C,
    genreLabel: 'Ambient',
    durationLabel: '8:40',
    durationSec: 520,
    peaks: mockAmbientPeaks(3, 4096),
    progress: 0,
    ambientRgb: [36, 78, 128],
  },
];

const meta = {
  title: 'Tahti/Media/AmbientTrackList',
  component: AmbientTrackList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Listing of ambient+waveform rows. The toolbar row holds an optional filter box, sort, and a Track size button whose popover is a vertical strip of view icons: Large / Medium / Small (plus Grid / List where offered), labels in tooltips. Sort and the size button always share a row.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="bg-background mx-auto w-full max-w-3xl p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AmbientTrackList>;

export default meta;
type Story = StoryObj<typeof meta>;

async function verifyListing(canvasElement: HTMLElement) {
  const rows = within(canvasElement).getAllByTestId('ambient-track-row');
  await expect(rows).toHaveLength(3);
  for (const row of rows) {
    row.scrollIntoView({ block: 'nearest' });
    const wave = await within(row).findByRole('img', { name: /^Seek / });
    await waitFor(() => expect(wave).toHaveAttribute('data-state', 'ready'));
    await expect(wave).toHaveAttribute('data-waveform', 'peaks');
    await expect(wave).toBeVisible();
    await expect(wave.getBoundingClientRect().width).toBeGreaterThan(100);
  }
}

export const Default: Story = {
  play: async ({ canvasElement }) => verifyListing(canvasElement),
  args: {
    items: ITEMS,
    persistDensity: false,
    defaultDensity: 'comfortable',
  },
};

export const CompactDefault: Story = {
  play: Default.play,
  args: {
    items: ITEMS,
    persistDensity: false,
    defaultDensity: 'compact',
  },
};

export const DenseDefault: Story = {
  play: Default.play,
  args: {
    items: ITEMS,
    persistDensity: false,
    defaultDensity: 'dense',
  },
};

/** Grid offered (as on Collections, Favorites, Listen): pick it from the
 * Track size popover to see cover cards with play. */
export const WithGrid: Story = {
  args: {
    items: ITEMS,
    allowGrid: true,
    persistDensity: false,
  },
  play: async ({ canvasElement }) => {
    await pickTrackView(canvasElement, 'Grid');
    await waitFor(() =>
      expect(
        within(canvasElement).getByTestId('ambient-track-grid'),
      ).toBeVisible(),
    );
  },
};

/** The Track size popover open: a vertical strip of icons (row sizes, Grid,
 * List) with no visible labels, the current view highlighted. */
export const TrackSizePopover: Story = {
  args: {
    items: ITEMS,
    allowGrid: true,
    renderList: () => <p>Plain table</p>,
    persistDensity: false,
    defaultDensity: 'compact',
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', {
        name: 'Track size: Medium',
      }),
    );
    const body = withinBody(canvasElement);
    await waitFor(() =>
      expect(body.getByRole('menu', { name: 'Track size' })).toBeVisible(),
    );
    await expect(
      body
        .getAllByRole('menuitemradio')
        .map((item: HTMLElement) => item.textContent),
    ).toEqual(['Large', 'Medium', 'Small', 'Grid', 'List']);
    await expect(
      body.getByRole('menuitemradio', { name: 'Medium' }),
    ).toHaveAttribute('aria-checked', 'true');
    const boxes = body
      .getAllByRole('menuitemradio')
      .map((item: HTMLElement) => item.getBoundingClientRect());
    for (let index = 1; index < boxes.length; index++) {
      await expect(Math.abs(boxes[index].left - boxes[0].left)).toBeLessThan(2);
      await expect(boxes[index].top).toBeGreaterThan(boxes[index - 1].top);
    }
    for (const box of boxes) {
      await expect(box.width).toBeLessThan(56);
    }
  },
};

/** Narrow toolbar without a filter: the count wraps if it must, but the sort
 * dropdown and the Track size button stay side by side. */
export const SortAndSizeStayTogether: Story = {
  args: {
    items: ITEMS,
    persistDensity: false,
    toolbarEnd: (
      <Select
        className="w-44"
        aria-label="Sort tracks"
        options={[
          { id: 'default', label: 'Default order' },
          { id: 'title', label: 'Title A–Z' },
        ]}
        value="default"
        onValueChange={() => undefined}
      />
    ),
  },
  decorators: [
    (Story) => (
      <div className="w-full max-w-[260px]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const toolbar = within(
      within(canvasElement).getByTestId('ambient-track-list-toolbar'),
    );
    const sort = toolbar.getByRole('button', { name: 'Sort tracks' });
    const size = toolbar.getByRole('button', { name: /^Track size/ });
    const center = (element: HTMLElement) => {
      const box = element.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    await expect(Math.abs(center(sort) - center(size))).toBeLessThan(4);
  },
};

/** A page filter leads the toolbar: filter box, sort and the Track size
 * button share one row (desktop library local files). */
export const FilterSortAndSizeRow: Story = {
  args: {
    items: ITEMS,
    persistDensity: false,
    toolbarStart: (
      <Input
        type="search"
        aria-label="Search tracks"
        placeholder="Title, artist, or file name"
      />
    ),
    toolbarEnd: (
      <Select
        className="w-44"
        aria-label="Sort tracks"
        options={[
          { id: 'default', label: 'Default order' },
          { id: 'title', label: 'Title A–Z' },
        ]}
        value="default"
        onValueChange={() => undefined}
      />
    ),
  },
  play: async ({ canvasElement }) => {
    const toolbar = within(
      within(canvasElement).getByTestId('ambient-track-list-toolbar'),
    );
    const controls = [
      toolbar.getByRole('searchbox', { name: 'Search tracks' }),
      toolbar.getByRole('button', { name: 'Sort tracks' }),
      toolbar.getByRole('button', { name: /^Track size/ }),
    ];
    const centers = controls.map((control) => {
      const box = control.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    for (const center of centers) {
      await expect(Math.abs(center - centers[0])).toBeLessThan(4);
    }
  },
};

export const Controlled: StoryObj<typeof AmbientTrackList> = {
  render: function ControlledStory() {
    const [density, setDensity] = useState<'comfortable' | 'compact' | 'dense'>(
      'comfortable',
    );
    return (
      <AmbientTrackList
        items={ITEMS}
        density={density}
        onDensityChange={setDensity}
        toolbarEnd={
          <span className="text-foreground-secondary text-xs">
            Size: {density}
          </span>
        }
      />
    );
  },
};

export const Empty: Story = {
  args: {
    items: [],
    persistDensity: false,
    emptyMessage: 'Nothing in this filter.',
  },
};

export const PhoneWidth: Story = {
  ...Default,
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  decorators: [
    (Story) => (
      <div className="w-full max-w-[358px]">
        <Story />
      </div>
    ),
  ],
};

/** On a phone with nothing picked yet, a listing opens as its plain list. */
export const PhoneDefaultsToList: Story = {
  args: {
    items: ITEMS,
    renderList: () => <p>Plain table</p>,
    persistDensity: false,
    defaultDensity: 'compact',
  },
  beforeEach: stubPhoneViewport,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Plain table')).toBeVisible();
    await expect(
      canvas.getByTestId('ambient-track-list').getAttribute('data-density'),
    ).toBe('list');
  },
};

/** A channel catalog as the API sends it: READY rows with stored peaks, a
 * READY row whose peaks are missing (flat bars, no loading pulse) and an
 * upload still processing. No row fetches audio to draw its waveform. */
export const ServerPeaksStates: Story = {
  args: {
    items: [
      ITEMS[0]!,
      { ...ITEMS[1]!, title: 'Missing peaks', peaks: null },
      {
        ...ITEMS[2]!,
        title: 'Still processing',
        peaks: null,
        processing: true,
      },
    ],
    persistDensity: false,
    defaultDensity: 'compact',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Processing audio',
    );
    const stored = await canvas.findByRole('img', {
      name: `Seek ${ITEMS[0]!.title}`,
    });
    const missing = canvas.getByRole('img', { name: 'Seek Missing peaks' });
    await expect(stored).toHaveAttribute('data-waveform', 'peaks');
    await expect(missing).toHaveAttribute('data-waveform', 'empty');
    for (const wave of [stored, missing]) {
      await expect(wave).toHaveAttribute('data-state', 'ready');
    }
    await expect(
      canvasElement.querySelector('[data-state="loading"]'),
    ).toBeNull();
  },
};

export const ProcessingUpload: Story = {
  args: {
    items: [
      ...ITEMS.slice(0, 2),
      { ...ITEMS[2]!, title: 'New upload', peaks: null, processing: true },
    ],
    persistDensity: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Processing audio',
    );
    const waves = await canvas.findAllByRole('img', { name: /^Seek / });
    await expect(waves).toHaveLength(2);
    for (const wave of waves) {
      await waitFor(() => expect(wave).toHaveAttribute('data-state', 'ready'));
    }
  },
};

/** Large rows lead with the artwork: 240px square at desktop width (`lg:size-60`),
 * with play / pause and the duration overlaid on it instead of a separate play
 * column. */
export const ArtworkFirst: Story = {
  args: {
    items: ITEMS.map((item) => ({ ...item, onPlay: () => undefined })),
    persistDensity: false,
    defaultDensity: 'comfortable',
  },
  decorators: [
    (Story) => (
      <div className="w-[1024px] max-w-full">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const [artwork] = within(canvasElement).getAllByTestId(
      'ambient-track-row-artwork',
    );
    const box = artwork!.getBoundingClientRect();
    await expect(Math.round(box.width)).toBe(240);
    await expect(Math.round(box.height)).toBe(240);
    await expect(
      within(artwork!).getByTestId('media-artwork-play'),
    ).toHaveAttribute('aria-label', 'Play Moody Electronica vol. 40');
  },
};

const PHONE_ITEMS: AmbientTrackListItem[] = ITEMS.map((item, index) => ({
  ...item,
  title:
    index === 0
      ? 'Moody Electronica vol. 40 (extended night drive edition)'
      : item.title,
  stats: {
    releaseDate: `2026-0${index + 6}-12T10:00:00.000Z`,
    likes: 12 + index,
    plays: 1204 - index * 300,
    downloads: 3,
  },
  isCurrent: index === 1,
  isPlaying: index === 1,
  onPlay: () => undefined,
}));

/** One date per row (the clock in the stats), the same artwork width on
 * every row including the playing one, and nothing spilling out of a row.
 * At phone width the list drops its panel so every row spans the content
 * width, and the actions and stats run under the artwork. */
async function verifyPhoneRows(canvasElement: HTMLElement) {
  const rows = within(canvasElement).getAllByTestId('ambient-track-row');
  await expect(rows).toHaveLength(3);
  const list = within(canvasElement).getByTestId('ambient-track-list');
  await expect(list).toHaveAttribute('data-flush');
  const content = list.parentElement!.getBoundingClientRect();
  for (const row of rows) {
    const box = row.getBoundingClientRect();
    await expect(Math.abs(box.left - content.left)).toBeLessThanOrEqual(1);
    await expect(Math.abs(box.right - content.right)).toBeLessThanOrEqual(1);
  }
  const artworkWidths = rows.map((row) =>
    Math.round(
      within(row)
        .getByTestId('ambient-track-row-artwork')
        .getBoundingClientRect().width,
    ),
  );
  await expect(new Set(artworkWidths).size).toBe(1);
  await expect(artworkWidths[0]).toBeGreaterThanOrEqual(96);
  for (const row of rows) {
    await expect(row.querySelectorAll('time')).toHaveLength(1);
    const box = row.getBoundingClientRect();
    for (const text of row.querySelectorAll('p, h3')) {
      const r = text.getBoundingClientRect();
      await expect(r.right).toBeLessThanOrEqual(box.right + 0.5);
      await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth + 1);
    }
    if (window.innerWidth < 768) {
      const artwork = within(row).getByTestId('ambient-track-row-artwork');
      const actions = within(row).getByTestId('ambient-track-row-actions');
      await expect(Math.round(actions.getBoundingClientRect().left)).toBe(
        Math.round(artwork.getBoundingClientRect().left),
      );
      await expect(actions.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        artwork.getBoundingClientRect().bottom,
      );
    }
  }
  const current = rows[1]!;
  await expect(
    within(current).getByTestId('media-artwork-play'),
  ).toHaveAttribute('data-current', 'true');
}

function phoneStory(density: 'comfortable' | 'compact' | 'dense'): Story {
  return {
    args: { items: PHONE_ITEMS, density },
    parameters: { viewport: { defaultViewport: 'mobile1' } },
    globals: { viewport: { value: 'mobile1', isRotated: false } },
    beforeEach: stubPhoneViewport,
    decorators: [
      (Story) => (
        <div className="w-full max-w-[358px]">
          <Story />
        </div>
      ),
    ],
    play: async ({ canvasElement }) => verifyPhoneRows(canvasElement),
  };
}

export const PhoneComfortable = phoneStory('comfortable');
export const PhoneCompact = phoneStory('compact');
export const PhoneDense = phoneStory('dense');
