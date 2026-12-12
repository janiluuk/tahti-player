import type { Meta, StoryObj } from '@storybook/react-vite';
import { SignupThemeGuide } from '@tahti-web/components/SignupThemeGuide';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof SignupThemeGuide> = {
  title: 'Tahti/Auth/SignupThemeGuide',
  component: SignupThemeGuide,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Sign-up confirmation: while the listener waits for the email, a guided look picker (light or dark, then one of six starter themes applied straight away). Skippable; Settings → Themes has the rest.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Intro: Story = {};

export const PickATheme: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Choose a look' }),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(canvas.getAllByRole('radio')).toHaveLength(6);
  },
};
