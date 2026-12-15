import {
  act,
  cleanup,
  fireEvent,
  screen,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CardsRowWrapper as Wrapper } from './CardsRow.test-wrapper';

function wheel(deltaY: number, times: number) {
  for (let i = 0; i < times; i += 1) {
    act(() => {
      fireEvent.wheel(screen.getByTestId('cards-row-size'), { deltaY });
    });
  }
}
const grow = (times: number) => wheel(-100, times);
const shrink = (times: number) => wheel(100, times);

beforeEach(() => {
  window.localStorage.removeItem('tahti.cardsRow.size');
});

describe('CardsRow', () => {
  beforeEach(() => {
    Wrapper.overflow(2000, 800);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('(Snapshot) renders correctly with items', () => {
    const { container } = Wrapper.mount();
    expect(container.firstChild).toMatchSnapshot();
  });

  it('names the filter box after its placeholder', () => {
    Wrapper.mount();

    expect(screen.getByTestId('cards-row-filter')).toHaveAccessibleName();
  });

  it('hides the filter box until the row reaches filterMinItems', () => {
    Wrapper.mount({ filterMinItems: 99 });
    expect(screen.queryByTestId('cards-row-filter')).toBeNull();
  });

  it('renders all card titles when no filter is applied', () => {
    Wrapper.mount();

    expect(Wrapper.card('Midnight Drive')).toBeInTheDocument();
    expect(Wrapper.card('Northern Lights')).toBeInTheDocument();
    expect(Wrapper.card('Echoes of Silence')).toBeInTheDocument();
  });

  it('filters cards by title when user types in the filter input', async () => {
    Wrapper.mount();

    await Wrapper.filter.type('midnight');

    expect(Wrapper.card('Midnight Drive')).toBeInTheDocument();
    expect(Wrapper.card('Northern Lights')).not.toBeInTheDocument();
    expect(Wrapper.card('Echoes of Silence')).not.toBeInTheDocument();
  });

  it('shows nothing found state when filter matches no cards', async () => {
    Wrapper.mount();

    await Wrapper.filter.type('zzzzz');

    expect(Wrapper.nothingFound).toBeInTheDocument();
    expect(Wrapper.cards).toHaveLength(0);
  });

  it('clears the filter from the nothing-found empty action', async () => {
    Wrapper.mount();

    await Wrapper.filter.type('zzzzz');
    expect(Wrapper.nothingFound).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('cards-row-nothing-found-clear'));
    expect(Wrapper.cards).toHaveLength(6);
    expect(Wrapper.filter.input).toHaveValue('');
  });

  it('clears the filter when the clear filter button is clicked', async () => {
    Wrapper.mount();

    await Wrapper.filter.type('midnight');
    expect(Wrapper.cards).toHaveLength(1);

    await Wrapper.filter.clear();
    expect(Wrapper.cards).toHaveLength(6);
    expect(Wrapper.filter.input).toHaveValue('');
  });

  it('renders a badge next to the title when badge is set', () => {
    Wrapper.mount({ badge: 'Acme Music' });

    expect(Wrapper.badge).toBeInTheDocument();
    expect(Wrapper.badge).toHaveTextContent('Acme Music');
  });

  it('applies the section badge color class', () => {
    Wrapper.mount({ badge: 'Live', badgeColor: 'green' });

    expect(Wrapper.badge).toHaveClass(
      'bg-[color-mix(in_oklab,var(--accent-green)_18%,var(--background))]',
    );
  });

  it('puts section actions in the toolbar', () => {
    Wrapper.mount({ actions: <button type="button">Add new</button> });

    expect(
      within(screen.getByTestId('cards-row-controls')).getByRole('button', {
        name: 'Add new',
      }),
    ).toBeInTheDocument();
  });

  it('does not render a badge when badge is not set', () => {
    Wrapper.mount();

    expect(Wrapper.badge).not.toBeInTheDocument();
  });

  it('calls onClick when a card is clicked', async () => {
    const handleClick = vi.fn();
    Wrapper.mount({
      items: [{ id: '1', title: 'Clickable Album', onClick: handleClick }],
    });

    await userEvent.click(Wrapper.card('Clickable Album')!);

    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('hides the scroll buttons when every card fits, keeps the filter and zoom control', () => {
    Wrapper.overflow(600, 800);
    Wrapper.mount({ defaultLayout: 'cards' });

    expect(screen.getByTestId('cards-row-filter')).toBeInTheDocument();
    expect(screen.queryByTestId('cards-row-scroll-left')).toBeNull();
    expect(screen.getByTestId('cards-row-zoom')).toBeInTheDocument();
  });

  it('drops the filter from a short row in every layout, even when it overflows', async () => {
    const items = Wrapper.fixtures.defaultItems.slice(0, 3);
    Wrapper.mount({ defaultLayout: 'cards', items });

    expect(screen.queryByTestId('cards-row-filter')).toBeNull();
    expect(screen.getByTestId('cards-row-scroll-left')).toBeInTheDocument();
    shrink(2);
    expect(Wrapper.container).toHaveAttribute('data-layout', 'list');
    expect(screen.queryByTestId('cards-row-filter')).toBeNull();
  });

  it('disables the left arrow at the start of the row and keeps the arrows neutral', () => {
    Wrapper.mount({ defaultLayout: 'cards' });

    const left = screen.getByTestId('cards-row-scroll-left');
    const right = screen.getByTestId('cards-row-scroll-right');
    expect(left).toBeDisabled();
    expect(right).toBeEnabled();
    expect(right.className).not.toContain('bg-primary');
  });

  it('shows the filter and scroll buttons on a long row that overflows', () => {
    Wrapper.mount({ defaultLayout: 'cards' });

    expect(screen.getByTestId('cards-row-filter')).toBeInTheDocument();
    expect(screen.getByTestId('cards-row-scroll-left')).toBeInTheDocument();
  });

  it('keeps the filter visible while a filter is applied', async () => {
    Wrapper.mount({ defaultLayout: 'cards' });
    Wrapper.overflow(200, 800);

    await Wrapper.filter.type('midnight');

    expect(screen.getByTestId('cards-row-filter')).toBeInTheDocument();
  });

  it('opens an item size slider from one button and steps through the sizes', async () => {
    Wrapper.mount({ defaultLayout: 'cards' });
    const button = screen.getByTestId('cards-row-size');
    expect(button).toHaveAccessibleName('Item size: Cards');
    await userEvent.click(button);
    expect(await screen.findByTestId('cards-row-size-panel')).toBeTruthy();
    grow(2);
    expect(Wrapper.container).toHaveAttribute('data-layout', 'full');
    expect(screen.getByTestId('cards-row-full')).toBeInTheDocument();
    shrink(4);
    expect(Wrapper.container).toHaveAttribute('data-layout', 'list');
    expect(screen.getByTestId('cards-row-list')).toBeInTheDocument();
    shrink(1);
    expect(Wrapper.container).toHaveAttribute('data-layout', 'list');
  });

  it('remembers the chosen size and changes the card width', () => {
    Wrapper.mount({ defaultLayout: 'cards' });
    grow(1);
    expect(window.localStorage.getItem('tahti.cardsRow.size')).toBe('3');
    const card = screen.getAllByTestId('card')[0]!;
    expect(
      getComputedStyle(card.closest('.scrollbar-hide')!).getPropertyValue(
        '--card-row-width',
      ),
    ).toBe('14.5rem');
    cleanup();
    Wrapper.mount();
    expect(screen.getByTestId('cards-row-size')).toHaveAccessibleName(
      'Item size: Large cards',
    );
  });
});

describe('CardsRow without a filter', () => {
  it('keeps the layout toggle and drops the filter box', async () => {
    const { render } = await import('@testing-library/react');
    const { CardsRow } = await import('./CardsRow');
    render(
      <CardsRow
        title="Recently played"
        items={[{ id: 'a', title: 'A' }]}
        labels={{ filterPlaceholder: 'Filter…', nothingFound: 'None' }}
        filterable={false}
        defaultLayout="cards"
      />,
    );
    expect(screen.queryByTestId('cards-row-filter')).toBeNull();
    expect(screen.getByTestId('cards-row-zoom')).toBeTruthy();
  });
});

describe('CardsRow with custom cards', () => {
  it('draws a rendered Card as a row in list view and full width in full view', async () => {
    const { render } = await import('@testing-library/react');
    const { CardsRow } = await import('./CardsRow');
    const { Card } = await import('../Card');
    const props = {
      title: 'Tahti Selects',
      items: [{ id: 'a', title: 'Aurora' }],
      labels: { filterPlaceholder: 'Filter…', nothingFound: 'None' },
      renderItem: (item: { id: string; title: string }) => (
        <Card title={item.title} onPlay={() => undefined} />
      ),
    };
    const { rerender } = render(<CardsRow {...props} layout="list" />);
    expect(screen.getByTestId('card')).toHaveAttribute('data-layout', 'row');
    rerender(<CardsRow {...props} layout="full" />);
    expect(screen.getByTestId('card')).toHaveAttribute('data-layout', 'full');
    expect(screen.getByTestId('card').className).toContain('w-full');
    rerender(<CardsRow {...props} layout="cards" />);
    expect(screen.getByTestId('card')).toHaveAttribute('data-layout', 'card');
  });

  it('wraps the cards into a grid with no scroll or size controls', async () => {
    const { render } = await import('@testing-library/react');
    const { CardsRow } = await import('./CardsRow');
    const { Card } = await import('../Card');
    render(
      <CardsRow
        title="Stations"
        wrap
        layout="list"
        items={[
          { id: 'a', title: 'Aurora' },
          { id: 'b', title: 'Borealis' },
        ]}
        labels={{ filterPlaceholder: 'Filter…', nothingFound: 'None' }}
        renderItem={(item) => <Card title={item.title} />}
      />,
    );
    expect(screen.getByTestId('cards-row')).toHaveAttribute(
      'data-layout',
      'wrap',
    );
    expect(screen.getByTestId('cards-row-wrap').className).toContain('grid');
    expect(screen.getAllByTestId('card')[0]).toHaveAttribute(
      'data-layout',
      'full',
    );
    expect(screen.queryByTestId('cards-row-zoom')).toBeNull();
    expect(screen.queryByTestId('cards-row-scroll-left')).toBeNull();
  });

  it('draws list rows with the TrackTable stripes and dividers', async () => {
    Wrapper.mount({ defaultLayout: 'cards' });
    shrink(2);
    const rows = screen.getByTestId('cards-row-list').querySelectorAll('li');
    expect(rows[0].className).toMatch(/bg-background-secondary/);
    expect(rows[1].className).toMatch(/(^| )bg-background( |$)/);
    expect(rows[0].className).toMatch(/border-b-/);
  });
});

describe('CardsRow removing a card', () => {
  it('fades the removed card out before it leaves the row', async () => {
    const { render, waitFor } = await import('@testing-library/react');
    const { CardsRow } = await import('./CardsRow');
    const { SKIP_ENTER_MOTION_ATTRIBUTE } =
      await import('../../hooks/useSkipEnterMotion');
    document.documentElement.removeAttribute(SKIP_ENTER_MOTION_ATTRIBUTE);
    try {
      const labels = { filterPlaceholder: 'Filter…', nothingFound: 'None' };
      const { rerender, container } = render(
        <CardsRow
          title="Recently played"
          labels={labels}
          defaultLayout="cards"
          items={[
            { id: 'a', title: 'Aurora' },
            { id: 'b', title: 'Borealis' },
          ]}
        />,
      );
      rerender(
        <CardsRow
          title="Recently played"
          labels={labels}
          defaultLayout="cards"
          items={[{ id: 'b', title: 'Borealis' }]}
        />,
      );
      const leaving = container.querySelector('[data-cards-row-item="a"]');
      expect(leaving).toHaveAttribute('aria-hidden', 'true');
      expect(leaving?.className).toContain('fade-out-0');
      await waitFor(() =>
        expect(container.querySelector('[data-cards-row-item="a"]')).toBeNull(),
      );
    } finally {
      document.documentElement.setAttribute(SKIP_ENTER_MOTION_ATTRIBUTE, '');
    }
  });
});
