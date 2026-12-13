import { render, RenderResult, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';

import {
  CardsRow,
  CardsRowBadgeColor,
  CardsRowItem,
  CardsRowLabels,
} from './CardsRow';

const user = userEvent.setup();

const defaultLabels: CardsRowLabels = {
  filterPlaceholder: 'Filter cards...',
  nothingFound: 'Nothing found',
};

const defaultItems: CardsRowItem[] = [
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
    title: 'Harbour Lights',
    subtitle: 'Saaristo',
    imageUrl: 'https://picsum.photos/300?random=4',
  },
  {
    id: '5',
    title: 'Frost Patterns',
    subtitle: 'Kaamos',
    imageUrl: 'https://picsum.photos/300?random=5',
  },
  {
    id: '6',
    title: 'Slow Rivers',
    subtitle: 'Virta',
    imageUrl: 'https://picsum.photos/300?random=6',
  },
];

type MountOptions = {
  title?: string;
  badge?: string;
  badgeColor?: CardsRowBadgeColor;
  items?: CardsRowItem[];
  labels?: CardsRowLabels;
  defaultLayout?: 'cards' | 'list';
  actions?: ReactNode;
  filterMinItems?: number;
};

export const CardsRowWrapper = {
  mount(options: MountOptions = {}): RenderResult {
    const {
      title = 'Top Albums',
      badge,
      badgeColor,
      items = defaultItems,
      labels = defaultLabels,
      defaultLayout = 'cards',
      actions,
      filterMinItems,
    } = options;

    return render(
      <CardsRow
        title={title}
        badge={badge}
        badgeColor={badgeColor}
        items={items}
        labels={labels}
        defaultLayout={defaultLayout}
        actions={actions}
        filterMinItems={filterMinItems}
      />,
    );
  },

  get container() {
    return screen.getByTestId('cards-row');
  },

  get cards() {
    return within(this.container).queryAllByTestId('card');
  },

  card(title: string) {
    return (
      this.cards.find(
        (card) =>
          within(card).queryByTestId('card-title')?.textContent === title,
      ) ?? null
    );
  },

  get badge() {
    return within(this.container).queryByTestId('cards-row-badge');
  },

  get controls() {
    return screen.getByTestId('cards-row-controls');
  },

  overflow(scrollWidth: number, clientWidth: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(
      scrollWidth,
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
      clientWidth,
    );
  },

  get nothingFound() {
    return within(this.container).queryByTestId('cards-row-nothing-found');
  },

  filter: {
    get input() {
      return screen.getByTestId('cards-row-filter');
    },
    async type(text: string) {
      await user.type(this.input, text);
    },
    async clear() {
      await user.click(screen.getByTestId('cards-row-clear-filter'));
    },
  },

  fixtures: {
    defaultItems,
    defaultLabels,
  },
};
