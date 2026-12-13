import type { Meta, StoryObj } from '@storybook/react-vite';
import { EventDescription } from '@tahti-web/components/events/EventDescription';
import { EventPriceLabel } from '@tahti-web/components/events/EventPriceLabel';
import { expect, within } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';

const WALL =
  'Minkä joululaulun haluaisit kuulla? Tänä iltana sinä saat vaikuttaa siihen, mitä lauletaan! Ravintolaillan yhteydessä yleisö saa äänestää, minkä joululaulun SoMa Ensemble esittää a cappellana seuraavaksi. Jos ostat liput isommalle seurueelle, voit halutessasi olla yhteydessä Varikko Panimoon ja tehdä pöytävarauksen. Näin varmistat seurueellesi pääsyn yhteiseen pöytään. Liput 15 €, lisätietoja https://biletti.fi/e/toivelaulukonsertti-oulu.\n\nBiletti.fi';

const meta: Meta<typeof EventDescription> = {
  title: 'Tahti/Events/EventDescription',
  component: EventDescription,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Event page description: an imported wall of text becomes short paragraphs, links are clickable and the source credit drops to small print. The price line reads the price from the text, or says Free when there is no price and no ticket link.',
      },
    },
  },
  args: { text: WALL },
  decorators: [withTahtiRouter('/events/evt-1')],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ImportedWallOfText: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <EventPriceLabel
        event={{ description: args.text, ticketUrl: 'https://biletti.fi' }}
      />
      <EventDescription {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const description = await canvas.findByTestId('event-description');
    await expect(
      description.querySelectorAll('p').length,
    ).toBeGreaterThanOrEqual(3);
    await expect(
      canvas.getByTestId('event-description-credit'),
    ).toHaveTextContent('Biletti.fi');
    await expect(canvas.getByTestId('event-price')).toHaveTextContent('15');
    await expect(
      canvas.getByRole('link', { name: /biletti\.fi\/e\// }),
    ).toBeVisible();
  },
};

export const FreeWithoutTickets: Story = {
  args: {
    text: 'Töölön musiikkiopiston lauluyhtyeet esittävät joululauluja kirjastossa.\n\nLähde: Helsingin kaupungin tapahtumarajapinta (Linked Events), CC BY 4.0.',
  },
  render: (args) => (
    <div className="flex flex-col gap-4">
      <EventPriceLabel event={{ description: args.text, ticketUrl: null }} />
      <EventDescription {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByTestId('event-price')).toHaveTextContent(
      'Free',
    );
  },
};
