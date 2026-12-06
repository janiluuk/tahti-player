import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChannelBlocksSection } from '@tahti-web/components/disco-widgets/ChannelBlocksSection';
import { expect, within } from 'storybook/test';

const addon = (id: string, name: string) => ({
  installId: `install-${id}`,
  widgetSlug: id,
  name,
  sandboxUrl: 'about:blank',
  version: '1.0.0',
  position: 0,
  config: {},
  context: { channelSlug: 'northern-lights' },
});

type Width = 'FULL' | 'HALF' | 'THIRD';

const addonBlock = (id: string, width: Width, position: number) => ({
  id,
  type: 'ADDON' as const,
  width,
  position,
  logoUrl: null,
  addon: addon(id, `Add-on ${id}`),
});

const logoBlock = (
  id: string,
  width: Width,
  position: number,
  logoUrl: string | null,
) => ({
  id,
  type: 'LOGO' as const,
  width,
  position,
  logoUrl,
  addon: null,
});

const rowWidths = (canvasElement: HTMLElement) =>
  within(canvasElement)
    .getAllByTestId('channel-block-row')
    .map((row) =>
      within(row)
        .getAllByTestId('channel-block')
        .map((block) => block.dataset.width),
    );

const meta: Meta<typeof ChannelBlocksSection> = {
  title: 'Tahti/Widgets/ChannelBlocksSection',
  component: ChannelBlocksSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The channel layout from `/api/v1/channels/:slug/blocks`: logo and add-on blocks in rows of Full, Half and Third widths, packed like the legacy dashboard. Narrow columns stack every block. Artists set widths in the add-on manager (Studio add-ons). Add-on iframes point at a placeholder here, so they render blank. Empty and logo-without-image are covered (`Empty`, `EmptyLogoSlotSkipped`). Logo-block editor stays in Studio add-ons (not this section) — documented Missing states only.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const MixedWidths: Story = {
  args: {
    blocks: [
      {
        id: 'logo',
        type: 'LOGO',
        width: 'FULL',
        position: 0,
        logoUrl: 'https://picsum.photos/seed/tahti-logo/900/300',
        addon: null,
      },
      {
        id: 'a',
        type: 'ADDON',
        width: 'HALF',
        position: 1,
        logoUrl: null,
        addon: addon('a', 'Live status'),
      },
      {
        id: 'b',
        type: 'ADDON',
        width: 'HALF',
        position: 2,
        logoUrl: null,
        addon: addon('b', 'Upcoming shows'),
      },
      {
        id: 'c',
        type: 'ADDON',
        width: 'THIRD',
        position: 3,
        logoUrl: null,
        addon: addon('c', 'Merch'),
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByTestId('channel-block-row');
    await expect(rows).toHaveLength(3);
    await expect(within(rows[0]!).getByAltText('Channel logo')).toBeTruthy();
    await expect(
      within(rows[1]!)
        .getAllByTestId('channel-block')
        .map((block) => block.dataset.width),
    ).toEqual(['HALF', 'HALF']);
    await expect(
      within(rows[2]!).getByTestId('channel-block').dataset.width,
    ).toBe('THIRD');
  },
};

export const FullWidthStack: Story = {
  args: {
    blocks: [
      addonBlock('a', 'FULL', 0),
      addonBlock('b', 'FULL', 1),
      addonBlock('c', 'FULL', 2),
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([
      ['FULL'],
      ['FULL'],
      ['FULL'],
    ]);
  },
};

export const TwoHalves: Story = {
  args: { blocks: [addonBlock('a', 'HALF', 0), addonBlock('b', 'HALF', 1)] },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([['HALF', 'HALF']]);
  },
};

export const ThreeThirds: Story = {
  args: {
    blocks: [
      addonBlock('a', 'THIRD', 0),
      addonBlock('b', 'THIRD', 1),
      addonBlock('c', 'THIRD', 2),
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([
      ['THIRD', 'THIRD', 'THIRD'],
    ]);
  },
};

export const HalfPlusThirdThenWrap: Story = {
  args: {
    blocks: [
      addonBlock('a', 'HALF', 0),
      addonBlock('b', 'THIRD', 1),
      addonBlock('c', 'THIRD', 2),
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          'A Half and a Third fill five of six units; the next Third does not fit, so it starts a new row and the gap stays empty.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([
      ['HALF', 'THIRD'],
      ['THIRD'],
    ]);
  },
};

export const LogoFullThenThirds: Story = {
  args: {
    blocks: [
      logoBlock(
        'logo',
        'FULL',
        0,
        'https://picsum.photos/seed/tahti-logo/900/300',
      ),
      addonBlock('a', 'THIRD', 1),
      addonBlock('b', 'THIRD', 2),
      addonBlock('c', 'THIRD', 3),
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([
      ['FULL'],
      ['THIRD', 'THIRD', 'THIRD'],
    ]);
  },
};

export const HalfLogoBesideHalfAddon: Story = {
  args: {
    blocks: [
      logoBlock(
        'logo',
        'HALF',
        0,
        'https://picsum.photos/seed/tahti-logo/900/300',
      ),
      addonBlock('a', 'HALF', 1),
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([['HALF', 'HALF']]);
  },
};

export const EmptyLogoSlotSkipped: Story = {
  args: {
    blocks: [
      logoBlock('logo-empty', 'FULL', 0, null),
      addonBlock('a', 'HALF', 1),
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          'A logo block without an image keeps its row slot but renders nothing, so no empty thumbnail appears.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(rowWidths(canvasElement)).toEqual([['FULL'], ['HALF']]);
  },
};

export const Empty: Story = {
  args: { blocks: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryAllByTestId('channel-block-row')).toHaveLength(0);
    await expect(canvas.queryAllByTestId('channel-block')).toHaveLength(0);
  },
};
