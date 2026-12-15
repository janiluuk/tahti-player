import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, within } from 'storybook/test';

import { Card, CardsRow } from '@tahti-player/ui';

const meta = {
  title: 'Components/CardsRow',
  component: CardsRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Horizontally scrolling card row (Listen rails, radio presets). One size button opens a slider (list, three card sizes, full artwork); the wheel steps it and the choice is remembered; phones default to list. `badgeColor` keys the title pill (live = green, radio = cyan, history = yellow). Missing states: per-item overlay/actions slot on the default Card path.',
      },
    },
  },
  tags: ['autodocs'],
  beforeEach: () => {
    window.localStorage.removeItem('tahti.cardsRow.size');
  },
} satisfies Meta<typeof CardsRow>;

const stepSize = (canvasElement: HTMLElement, steps: number) => {
  const button = within(canvasElement).getByTestId('cards-row-size');
  for (let i = 0; i < Math.abs(steps); i += 1) {
    fireEvent.wheel(button, { deltaY: steps > 0 ? -100 : 100 });
  }
};

export default meta;
type Story = StoryObj<typeof meta>;

const labels = {
  filterPlaceholder: 'Filter albums...',
  nothingFound: 'No albums match your filter',
  showAsCards: 'Show as cards',
  showAsList: 'Show as list',
};

const items = [
  {
    id: '1',
    title: 'Midnight Drive',
    subtitle: 'Neon City',
    imageUrl: 'https://picsum.photos/300?random=1',
  },
  {
    id: '2',
    title: 'Northern Lights',
    subtitle: 'Aurora',
    imageUrl: 'https://picsum.photos/300?random=2',
  },
  {
    id: '3',
    title: 'Echoes of Silence',
    subtitle: 'The Wanderers',
    imageUrl: 'https://picsum.photos/300?random=3',
  },
  {
    id: '4',
    title: 'Fragments',
    subtitle: 'Kite & Co.',
    imageUrl: 'https://picsum.photos/300?random=4',
  },
  {
    id: '5',
    title: 'Citrus Skies',
    subtitle: 'Mango Groove',
    imageUrl: 'https://picsum.photos/300?random=5',
  },
  {
    id: '6',
    title: 'Binary Love',
    subtitle: '01100010',
    imageUrl: 'https://picsum.photos/300?random=6',
  },
  {
    id: '7',
    title: 'Crimson Tide',
    subtitle: 'Harbor',
    imageUrl: 'https://picsum.photos/300?random=7',
  },
  {
    id: '8',
    title: 'Static Bloom',
    subtitle: 'Flora',
    imageUrl: 'https://picsum.photos/300?random=8',
  },
  {
    id: '9',
    title: 'Sunset Motifs',
    subtitle: 'Parasol',
    imageUrl: 'https://picsum.photos/300?random=9',
  },
  {
    id: '10',
    title: 'Hologram',
    subtitle: 'Vapors',
    imageUrl: 'https://picsum.photos/300?random=10',
  },
];

export const WithItems: Story = {
  args: {
    title: 'Top Albums',
    items,
    labels,
    defaultLayout: 'cards',
  },
};

/** Phone width (375px): list is the default; toolbar icon switches to cards. */
export const MobileView: Story = {
  args: {
    title: 'Your feed',
    items,
    labels,
  },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  render: (args) => (
    <div style={{ width: 375 }}>
      <CardsRow {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('cards-row')).toHaveAttribute(
      'data-layout',
      'list',
    );
    await expect(canvas.getByTestId('cards-row-list')).toBeVisible();
    stepSize(canvasElement, 1);
    await expect(canvas.getByTestId('cards-row')).toHaveAttribute(
      'data-layout',
      'cards',
    );
  },
};

export const ListMode: Story = {
  args: {
    title: 'Top Albums',
    items,
    labels,
    defaultLayout: 'list',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('cards-row-list')).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Show as cards' }),
    );
    await expect(canvas.getByTestId('cards-row')).toHaveAttribute(
      'data-layout',
      'cards',
    );
  },
};

export const WithBadge: Story = {
  args: {
    title: 'Top Albums',
    badge: 'Acme Music',
    items,
    labels,
  },
};

/** A row with fewer than six items has no filter box, in cards and list
 * layout and on a phone alike. */
export const ShortRowNoFilter: Story = {
  args: {
    title: 'Coming up',
    items: items.slice(0, 2),
    labels,
    defaultLayout: 'list',
  },
  decorators: [
    (Story) => (
      <div className="w-[390px] max-w-full">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByTestId('cards-row-filter')).toBeNull();
    stepSize(canvasElement, 1);
    await expect(canvas.queryByTestId('cards-row-filter')).toBeNull();
  },
};

export const Empty: Story = {
  args: {
    title: 'Top Albums',
    items: [],
    labels,
  },
};

export const NothingFound: Story = {
  name: 'Nothing found (clear filter)',
  args: {
    title: 'Top Albums',
    items,
    labels: {
      ...labels,
      clearFilter: 'Clear filter',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByTestId('cards-row-filter'),
      'zzzzz-no-match',
    );
    await expect(canvas.getByTestId('cards-row-nothing-found')).toBeVisible();
    await userEvent.click(canvas.getByTestId('cards-row-nothing-found-clear'));
    await expect(
      canvas.queryByTestId('cards-row-nothing-found'),
    ).not.toBeInTheDocument();
  },
};

const radioLabels = {
  filterPlaceholder: 'Filter stations...',
  nothingFound: 'No stations match your filter',
};

// Tahti-shaped mock data: internet radio presets, the closest real Listen
// page candidate for CardsRow (see docs/todo/storybook-cardsrow-combobox-audit.md)
// — production doesn't render this through CardsRow yet since its current
// per-item edit-cover overlay isn't representable in CardsRowItem's plain
// src/title/subtitle/onClick shape.
const radioItems = [
  { id: 'r1', title: 'Tahti Radio', subtitle: 'Curated rotation' },
  { id: 'r2', title: 'Deep Ambient FM', subtitle: 'Ambient · 128kbps' },
  { id: 'r3', title: 'Nordic Bass Collective', subtitle: 'Bass · 192kbps' },
  { id: 'r4', title: 'Warm Analog Radio', subtitle: 'Downtempo · 128kbps' },
  { id: 'r5', title: 'Late Night Techno', subtitle: 'Techno · 192kbps' },
  { id: 'r6', title: 'Fansub Community Picks', subtitle: 'Mixed · 128kbps' },
];

export const TahtiRadioRow: Story = {
  args: {
    title: 'Radio',
    items: radioItems,
    labels: radioLabels,
  },
};

/** One size button opens a slider from a list through three card sizes to
 * full artwork, which stretches each tile to the column. The mouse wheel
 * steps it too, and the choice is remembered for every row. */
export const ItemSizeSlider: Story = {
  args: {
    title: 'Top Albums',
    items,
    labels,
    defaultLayout: 'cards',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByTestId('cards-row-size');
    await expect(button).toHaveAccessibleName('Item size: Cards');
    await userEvent.click(button);
    await expect(
      within(document.body).getByTestId('cards-row-size-panel'),
    ).toBeVisible();
    stepSize(canvasElement, 2);
    await expect(canvas.getByTestId('cards-row')).toHaveAttribute(
      'data-layout',
      'full',
    );
    await expect(canvas.getByTestId('cards-row-full')).toBeInTheDocument();
    stepSize(canvasElement, -4);
    await expect(canvas.getByTestId('cards-row-list')).toBeInTheDocument();
    await expect(window.localStorage.getItem('tahti.cardsRow.size')).toBe('0');
  },
};

/** Rows that render their own `Card` (Listen widgets) draw it as a compact
 * row in list view instead of a full tile per line. */
export const CustomCardsAsRows: Story = {
  args: {
    title: 'Tahti Selects',
    items,
    labels,
    defaultLayout: 'list',
    renderItem: (item) => (
      <Card
        surface="neutral"
        src={item.imageUrl}
        title={item.title}
        subtitle={item.subtitle}
        onPlay={() => undefined}
      />
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cards = canvas.getAllByTestId('card');
    await expect(cards[0]).toHaveAttribute('data-layout', 'row');
  },
};
