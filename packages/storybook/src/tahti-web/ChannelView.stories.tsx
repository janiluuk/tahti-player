import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChannelView } from '@tahti-web/views/ChannelView';
import { expect, waitFor, within } from 'storybook/test';

import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof ChannelView> = {
  title: 'Tahti/Channel/ChannelView',
  component: ChannelView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The public channel page, assembled from Channel Designer layout blocks (see `channel:channelPageLayout.ts`). Chat is the page tab / right rail, not a layout block. Each block is rendered by `ChannelView`’s own `renderBlock` switch.',
      },
    },
  },
  args: { slug: 'northern-lights' },
  decorators: [withTahtiRouter('/channel/northern-lights')],
};

export default meta;
type Story = StoryObj<typeof meta>;
type StoryStep = Parameters<NonNullable<Story['play']>>[0]['step'];

export const Visitor: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener)],
};

// Signed in as the channel owner. Click "Edit design" in the header to open
// the live Channel Designer layout editor (add/reorder/show-hide for all
// eight blocks, including the Subscribe CTA).
export const Owner: Story = {
  decorators: [withMockAuth(MOCK_USERS.artist)],
};

/** Any CSS colour (rgb, oklch, …) as sRGB 0-255, via a 1×1 canvas. */
function toRgb(color: string): [number, number, number] {
  const context = document.createElement('canvas').getContext('2d')!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r!, g!, b!];
}

function luminance(color: string): number {
  const [r, g, b] = toRgb(color).map((part) => {
    const channel = part / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

function toRgbaAlpha(color: string): number {
  const context = document.createElement('canvas').getContext('2d')!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return context.getImageData(0, 0, 1, 1).data[3]! / 255;
}

/** The first opaque background behind `element`. */
function surfaceOf(element: Element): string {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const background = getComputedStyle(node).backgroundColor;
    if (toRgbaAlpha(background) > 0.99) {
      return background;
    }
  }
  return getComputedStyle(document.body).backgroundColor;
}

/** Track titles keep the theme's text colour on the row's own surface, whatever the channel's own colour scheme paints around them. Phones open the listing as the plain list, so either row kind counts. */
async function expectReadableTrackTitles(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  const rows = await canvas.findAllByTestId(
    /^(ambient-track-row|track-row)$/,
    {},
    { timeout: 5000 },
  );
  for (const row of rows) {
    const text = row.querySelector('h3') ?? row;
    const ratio = contrast(getComputedStyle(text).color, surfaceOf(text));
    await expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
}

/** Light mode (Aurora): the channel scheme is dark, the theme's surfaces light. */
export const LightTheme: Story = {
  globals: { themeId: 'nuclear:aurora', themeMode: 'light' },
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement }) => expectReadableTrackTitles(canvasElement),
};

/** Dark mode, same check. */
export const DarkTheme: Story = {
  globals: { themeId: 'nuclear:default', themeMode: 'dark' },
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement }) => expectReadableTrackTitles(canvasElement),
};

/** A phone in light mode. */
export const PhoneLightTheme: Story = {
  globals: { themeId: 'nuclear:aurora', themeMode: 'light' },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement }) => expectReadableTrackTitles(canvasElement),
};

/** Offline artist channel on a phone in light mode — stage empty, archive still readable. */
export const OfflinePhoneLight: Story = {
  args: { slug: 'midnight-cartography' },
  globals: { themeId: 'nuclear:aurora', themeMode: 'light' },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  decorators: [
    withTahtiRouter('/channel/midnight-cartography'),
    withMockAuth(MOCK_USERS.listener),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText('Off air')).toBeVisible());
    await expectReadableTrackTitles(canvasElement);
  },
};

/** The text on the channel's own background reads at 4.5:1 or better. */
async function expectReadable(element: Element) {
  const ratio = contrast(getComputedStyle(element).color, surfaceOf(element));
  await expect(ratio).toBeGreaterThanOrEqual(4.5);
}

/** A dark channel scheme under the light theme: headings, tabs and counts
 * sitting on the scheme background take the scheme's text colour, and track
 * rows keep the theme's text on their own opaque surface. */
export const DarkSchemeOnLightTheme: Story = {
  globals: { themeId: 'nuclear:aurora', themeMode: 'light' },
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement, step }) =>
    expectReadableDarkScheme(canvasElement, step, { countShown: true }),
};

/** The same dark scheme on a phone, where the track list drops its card and
 * its surface class, so the toolbar sits on the scheme background with the
 * scheme's text colour. Phones open the plain list, which prints its own
 * count, so the toolbar count is only checked when it is there. */
export const PhoneDarkSchemeOnLightTheme: Story = {
  globals: { themeId: 'nuclear:aurora', themeMode: 'light' },
  parameters: { viewport: { defaultViewport: 'mobile2' } },
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement, step }) => {
    await expectReadableDarkScheme(canvasElement, step, {
      countShown: window.innerWidth >= 640,
    });
    if (window.innerWidth < 640) {
      const list =
        within(canvasElement).getAllByTestId('ambient-track-list')[0]!;
      await expect(list).toHaveAttribute('data-flush');
      await expect(list).not.toHaveClass('bg-background-secondary');
    }
  },
};

async function expectReadableDarkScheme(
  canvasElement: HTMLElement,
  step: StoryStep,
  { countShown }: { countShown: boolean },
) {
  const canvas = within(canvasElement);
  const scheme = canvasElement.querySelector('[data-channel-scheme]')!;
  await expect(
    luminance(getComputedStyle(scheme).backgroundColor),
  ).toBeLessThan(0.05);

  await step('track titles', async () => {
    await expectReadableTrackTitles(canvasElement);
  });

  await step('section heading, tabs and track count', async () => {
    await expectReadable(
      await canvas.findByRole('heading', { name: 'Tracks' }),
    );
    for (const tab of within(
      canvas.getByTestId('channel-page-tabs'),
    ).getAllByRole('tab')) {
      await expectReadable(tab);
    }
    const count = within(
      canvas.getAllByTestId('ambient-track-list-toolbar')[0]!,
    ).queryByText(/\d+ tracks?/);
    if (countShown) {
      await expect(count).not.toBeNull();
    }
    if (count) {
      await expectReadable(count);
    }
  });
}
