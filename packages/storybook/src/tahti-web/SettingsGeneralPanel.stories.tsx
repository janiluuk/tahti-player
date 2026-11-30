import type { Meta, StoryObj } from '@storybook/react-vite';
import { useLanguageStore } from '@tahti-web/stores/languageStore';
import { GeneralPanel } from '@tahti-web/views/settings/panels/GeneralPanel';
import { expect, within } from 'storybook/test';

import { withPageSurface } from './_lib/decorators';

const meta: Meta<typeof GeneralPanel> = {
  title: 'Tahti/Settings/GeneralPanel',
  component: GeneralPanel,
  parameters: { layout: 'fullscreen' },
  decorators: [withPageSurface()],
  beforeEach: async () => {
    await useLanguageStore.getState().setChoice('en_US');
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('button', { name: /Language/ }),
    ).toHaveTextContent('🇬🇧 English');
  },
};
