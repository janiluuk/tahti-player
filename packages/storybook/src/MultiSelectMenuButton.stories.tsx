import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { MultiSelectMenuButton } from '@tahti-player/ui';

import { withinBody } from './tahti-web/_lib/play';

const OPTIONS = [
  { id: 'TRACK', label: 'Track' },
  { id: 'DJ_SET', label: 'DJ set' },
  { id: 'PODCAST', label: 'Podcast' },
] as const;

type OptionId = (typeof OPTIONS)[number]['id'];

function Controlled({ initial = [] as OptionId[] }: { initial?: OptionId[] }) {
  const [value, setValue] = useState<OptionId[]>(initial);
  return (
    <MultiSelectMenuButton
      label="Types"
      allLabel="All types"
      options={OPTIONS}
      value={value}
      onChange={setValue}
    />
  );
}

const meta: Meta<typeof MultiSelectMenuButton> = {
  title: 'Components/MultiSelectMenuButton',
  component: MultiSelectMenuButton,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Toolbar filter that opens a checkbox menu. Empty selection means all. Trigger stays idle until at least one option is checked. Missing states: search inside a long option list.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Idle chrome when every type is included. */
export const AllSelected: Story = {
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: /Types \(All types\)/ });
    await expect(trigger.getAttribute('aria-pressed')).toBeNull();
    await userEvent.click(trigger);
    const body = withinBody(canvasElement);
    await expect(
      body.getByRole('menuitemcheckbox', { name: 'Track' }),
    ).toHaveAttribute('aria-checked', 'false');
  },
};

/** Primary chrome after the listener narrows the set. */
export const SomeSelected: Story = {
  render: () => <Controlled initial={['DJ_SET']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: /Types \(DJ set\)/ });
    await expect(trigger).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(trigger);
    const body = withinBody(canvasElement);
    await expect(
      body.getByRole('menuitemcheckbox', { name: 'DJ set' }),
    ).toHaveAttribute('aria-checked', 'true');
  },
};
