import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, waitFor, within, type Mock } from 'storybook/test';

import type { QueueItem } from '@tahti-player/model';
import { QueuePanel } from '@tahti-player/ui';

const meta = {
  title: 'Components/QueuePanel',
  component: QueuePanel,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    isCollapsed: { control: 'boolean' },
    reorderable: { control: 'boolean' },
    onReorder: { action: 'reordered' },
    onSelectItem: { action: 'item selected' },
    onRemoveItem: { action: 'item removed' },
  },
} satisfies Meta<typeof QueuePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

const createMockItem = (
  id: string,
  title: string,
  artist: string,
  durationMs?: number,
  status: 'idle' | 'loading' | 'error' = 'idle',
): QueueItem => ({
  id,
  track: {
    title,
    artists: [{ name: artist, roles: ['primary'] }],
    durationMs,
    source: { provider: 'test', id },
    artwork: {
      items: [
        {
          url: `https://picsum.photos/seed/${id}/300`,
          width: 300,
          height: 300,
          purpose: 'thumbnail',
        },
      ],
    },
  },
  status,
  addedAtIso: new Date().toISOString(),
});

const mockItems: QueueItem[] = [
  createMockItem('1', 'Bohemian Rhapsody', 'Queen', 354000),
  createMockItem('2', 'Stairway to Heaven', 'Led Zeppelin', 482000),
  createMockItem('3', 'Hotel California', 'Eagles', 391000, 'loading'),
  createMockItem('4', 'Comfortably Numb', 'Pink Floyd', 382000),
  createMockItem('5', 'November Rain', "Guns N' Roses", 537000),
  createMockItem('6', 'Smells Like Teen Spirit', 'Nirvana', 301000),
  createMockItem('7', 'Under Pressure', 'Queen & David Bowie', 248000),
  createMockItem('8', 'Killer Queen', 'Queen', 181000),
];

const mockItemsWithError: QueueItem[] = [
  ...mockItems.slice(0, 4),
  {
    ...createMockItem('5', 'Broken Track', 'Unknown', 0, 'error'),
    error: 'Stream unavailable',
  },
  ...mockItems.slice(5),
];

export const Default: Story = {
  args: {
    items: mockItems,
    currentItemId: '3',
  },
};

export const Empty: Story = {
  args: {
    items: [],
  },
};

export const EmptyCustomLabels: Story = {
  args: {
    items: [],
    labels: {
      emptyTitle: 'Nothing to play',
      emptySubtitle: 'Search for music and add it here',
    },
  },
};

export const EmptyWithAction: Story = {
  args: {
    items: [],
    labels: {
      emptyTitle: 'Queue empty',
      emptySubtitle: 'Play a channel or radio to start listening',
    },
    emptyAction: (
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" className="text-sm underline">
          Discover
        </button>
        <button type="button" className="text-sm underline">
          Radio
        </button>
      </div>
    ),
  },
};

export const WithError: Story = {
  args: {
    items: mockItemsWithError,
    currentItemId: '3',
  },
};

export const SingleItem: Story = {
  args: {
    items: [mockItems[0]],
    currentItemId: '1',
  },
};

export const ManyItems: Story = {
  args: {
    items: [
      ...mockItems,
      ...mockItems.map((item, i) => ({
        ...item,
        id: `${item.id}-${i + 10}`,
      })),
      ...mockItems.map((item, i) => ({
        ...item,
        id: `${item.id}-${i + 20}`,
      })),
    ],
    currentItemId: '15',
  },
};

export const NotReorderable: Story = {
  args: {
    items: mockItems,
    currentItemId: '2',
    reorderable: false,
  },
};

export const Collapsed: Story = {
  args: {
    items: mockItems,
    currentItemId: '4',
    isCollapsed: true,
  },
};

export const CollapsedWithError: Story = {
  args: {
    items: mockItemsWithError,
    currentItemId: '6',
    isCollapsed: true,
  },
};

export const InSidebarWidth: Story = {
  render: (args) => (
    <div className="h-screen w-80">
      <QueuePanel {...args} />
    </div>
  ),
  args: {
    items: mockItems,
    currentItemId: '2',
  },
};

export const InNarrowSidebarCollapsed: Story = {
  render: (args) => (
    <div className="h-screen w-[54px] p-2">
      <QueuePanel {...args} />
    </div>
  ),
  args: {
    items: mockItems,
    currentItemId: '3',
    isCollapsed: true,
  },
};

const LONG_QUEUE_LENGTH = 5000;
const longQueue: QueueItem[] = Array.from(
  { length: LONG_QUEUE_LENGTH },
  (_, index) => {
    const item = createMockItem(
      `long-${index}`,
      `Long queue ${index + 1}`,
      'Artist',
      200_000,
    );
    return { ...item, track: { ...item.track, artwork: undefined } };
  },
);

const pointer = (type: string, target: EventTarget, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      isPrimary: true,
      pointerId: 1,
    }),
  );

function scrollParent(element: HTMLElement): HTMLElement {
  let node = element.parentElement;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return node;
    }
    node = node.parentElement;
  }
  throw new Error('no scrolling ancestor');
}

const nextFrame = () =>
  new Promise<number>((resolve) => requestAnimationFrame(resolve));

/** Frame-to-frame times (ms) while `step` runs once per frame. */
async function frameTimes(frames: number, step: (frame: number) => void) {
  const times: number[] = [];
  let last = await nextFrame();
  for (let frame = 0; frame < frames; frame += 1) {
    step(frame);
    const now = await nextFrame();
    times.push(now - last);
    last = now;
  }
  return times.sort((a, b) => a - b);
}

/**
 * 5,000 items: only the rows near the viewport are mounted. The play scrolls
 * the whole queue, then drags the first row down past the edge so dnd-kit
 * auto-scrolls the list, and drops it there.
 */
export const LongQueue5000: Story = {
  render: function LongQueue(args) {
    const [items, setItems] = useState(longQueue);
    return (
      <div className="h-[600px] w-80">
        <QueuePanel
          {...args}
          items={items}
          onReorder={(from, to) => {
            args.onReorder?.(from, to);
            setItems((current) => {
              const next = [...current];
              const [moved] = next.splice(from, 1);
              if (moved) {
                next.splice(to, 0, moved);
              }
              return next;
            });
          }}
        />
      </div>
    );
  },
  args: {
    items: longQueue,
    currentItemId: 'long-0',
    labels: { removeButton: 'Remove', playbackError: 'Playback error' },
    onReorder: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-queue-item-id][role="button"]'),
      ).not.toBeNull(),
    );
    const list = () => canvas.getByTestId('queue-virtual-list');
    const viewport = scrollParent(list());
    const mounted = () =>
      list().querySelectorAll('[data-queue-item-id]').length;
    await expect(mounted()).toBeLessThan(80);

    const flick = await frameTimes(120, () => {
      viewport.scrollTop += 200;
    });
    const jump = await frameTimes(60, (frame) => {
      viewport.scrollTop =
        ((frame + 1) / 60) * (viewport.scrollHeight - viewport.clientHeight);
    });
    console.info(
      `[queue 5k] 200 px/frame scroll: median ${flick[60]?.toFixed(1)} ms, p95 ${flick[113]?.toFixed(1)} ms, max ${flick[119]?.toFixed(1)} ms; whole queue in 60 frames: median ${jump[30]?.toFixed(1)} ms, max ${jump[59]?.toFixed(1)} ms`,
    );
    await expect(mounted()).toBeLessThan(80);
    await waitFor(() => {
      viewport.scrollTop = viewport.scrollHeight;
      expect(canvas.getByText(`Long queue ${LONG_QUEUE_LENGTH}`)).toBeTruthy();
    });
    await expect(mounted()).toBeLessThan(80);

    viewport.scrollTop = 0;
    const first = await canvas.findByText('Long queue 1');
    const row = first.closest<HTMLElement>('[data-queue-item-id]');
    if (!row) {
      throw new Error('first row not found');
    }
    const box = row.getBoundingClientRect();
    const edge = viewport.getBoundingClientRect();
    const x = box.left + box.width / 2;
    pointer('pointerdown', row, x, box.top + box.height / 2);
    pointer('pointermove', document, x, box.top + box.height / 2 + 12);
    await nextFrame();
    const drag = await frameTimes(90, () => {
      pointer('pointermove', document, x, edge.bottom - 4);
    });
    console.info(
      `[queue 5k] drag auto-scroll frames: median ${drag[45]?.toFixed(1)} ms, p95 ${drag[85]?.toFixed(1)} ms, max ${drag[89]?.toFixed(1)} ms; scrolled to ${Math.round(viewport.scrollTop)} px`,
    );
    await expect(viewport.scrollTop).toBeGreaterThan(200);
    pointer('pointermove', document, x, edge.top + edge.height / 2);
    await nextFrame();
    pointer('pointerup', document, x, edge.top + edge.height / 2);
    await waitFor(() =>
      expect(args.onReorder).toHaveBeenCalledWith(0, expect.any(Number)),
    );
    const [, to] = (args.onReorder as Mock).mock.calls[0] ?? [];
    console.info(`[queue 5k] dropped row 1 at index ${to}`);
    await expect(to).toBeGreaterThan(5);
  },
};
