import { describe, expect, it } from 'vitest';

import {
  eventDescriptionBlocks,
  eventPrice,
  eventPriceFromText,
} from './eventDescription';

const LINKED_EVENTS =
  'Leevi and the Leavingsin alkuperäisjäsenistä muodostuva Leavings-Orkesteri esittää konsertin.\n\nLähde: Helsingin kaupungin tapahtumarajapinta (Linked Events), CC BY 4.0.';

describe('eventDescriptionBlocks', () => {
  it('moves a trailing source credit out of the text', () => {
    expect(eventDescriptionBlocks(LINKED_EVENTS)).toEqual({
      paragraphs: [
        'Leevi and the Leavingsin alkuperäisjäsenistä muodostuva Leavings-Orkesteri esittää konsertin.',
      ],
      credit:
        'Lähde: Helsingin kaupungin tapahtumarajapinta (Linked Events), CC BY 4.0.',
    });
  });

  it('treats a bare site name at the end as the credit', () => {
    const blocks = eventDescriptionBlocks('Joululauluja.\n\nBiletti.fi');
    expect(blocks.credit).toBe('Biletti.fi');
    expect(blocks.paragraphs).toEqual(['Joululauluja.']);
  });

  it('keeps a lone paragraph even when it looks like a site name', () => {
    expect(eventDescriptionBlocks('klubitus.org').paragraphs).toEqual([
      'klubitus.org',
    ]);
  });

  it('cuts an unbroken wall of text every few sentences', () => {
    const sentence =
      'Ravintolaillan yhteydessä yleisö saa äänestää, minkä joululaulun yhtye esittää seuraavaksi.';
    const wall = Array.from({ length: 6 }, () => sentence).join(' ');
    const { paragraphs } = eventDescriptionBlocks(wall);
    expect(paragraphs.length).toBeGreaterThan(1);
    expect(paragraphs.join(' ')).toBe(wall);
    for (const paragraph of paragraphs) {
      expect(paragraph.length).toBeLessThanOrEqual(240);
    }
  });

  it('leaves short text and the author’s own line breaks alone', () => {
    expect(eventDescriptionBlocks('Ovet 18\nKeikka 20').paragraphs).toEqual([
      'Ovet 18\nKeikka 20',
    ]);
    expect(eventDescriptionBlocks('   ')).toEqual({
      paragraphs: [],
      credit: null,
    });
  });
});

describe('eventPriceFromText', () => {
  it.each([
    ['Liput 15 €', { kind: 'price', min: 15, max: null }],
    ['Liput 12,50 euroa ovelta', { kind: 'price', min: 12.5, max: null }],
    ['Tickets €20 at the door', { kind: 'price', min: 20, max: null }],
    ['Hinta 10–15 €', { kind: 'price', min: 10, max: 15 }],
    ['Liput 8 e', { kind: 'price', min: 8, max: null }],
    ['Vapaa pääsy!', { kind: 'free' }],
    ['Konsertti on maksuton.', { kind: 'free' }],
    ['Free entry before midnight', { kind: 'free' }],
    ['Liput 0 €', { kind: 'free' }],
  ])('reads %s', (text, expected) => {
    expect(eventPriceFromText(text)).toEqual(expected);
  });

  it.each([
    'Varaa pöytä numerosta 044 493 7939.',
    'Ovet klo 19-21, keikka 20.30.',
    LINKED_EVENTS,
    'Jos ostat liput isommalle seurueelle, ota yhteyttä.',
  ])('finds no price in %s', (text) => {
    expect(eventPriceFromText(text)).toBeNull();
  });
});

describe('eventPrice', () => {
  it('prefers the price in the text', () => {
    expect(
      eventPrice({ description: 'Liput 15 €', ticketUrl: 'https://x.fi' }),
    ).toEqual({ kind: 'price', min: 15, max: null });
  });

  it('says free when there is no price and nothing to buy', () => {
    expect(eventPrice({ description: LINKED_EVENTS, ticketUrl: null })).toEqual(
      { kind: 'free' },
    );
  });

  it('stays quiet when tickets are sold but the price is unknown', () => {
    expect(
      eventPrice({ description: LINKED_EVENTS, ticketUrl: 'https://lippu.fi' }),
    ).toBeNull();
  });

  it('prefers structured isFree and priceText from the API over text heuristics', () => {
    expect(
      eventPrice({
        description: 'Liput 20 €',
        ticketUrl: 'https://biletti.fi/e/x',
        isFree: true,
        priceText: null,
      }),
    ).toEqual({ kind: 'free' });
    expect(
      eventPrice({
        description: LINKED_EVENTS,
        ticketUrl: 'https://biletti.fi/e/x',
        isFree: false,
        priceText: '22 €',
      }),
    ).toEqual({ kind: 'price', min: 22, max: null });
    expect(
      eventPrice({
        description: LINKED_EVENTS,
        ticketUrl: 'https://lippu.fi/e/x',
        isFree: false,
        priceText: '10/5€',
      }),
    ).toEqual({ kind: 'label', text: '10/5€' });
    expect(
      eventPrice({
        description: LINKED_EVENTS,
        ticketUrl: null,
        isFree: false,
        priceText: null,
      }),
    ).toBeNull();
  });
});
