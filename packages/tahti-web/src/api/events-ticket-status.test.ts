import { describe, expect, it } from 'vitest';

import { normalizeEvent } from './events';

const base = {
  id: 'e1',
  title: 'Night',
  place: 'Club',
  location: 'Helsinki',
  startAt: '2027-01-10T20:00:00.000Z',
};

describe('normalizeEvent ticket state', () => {
  it('keeps a known ticket state and drops anything else', () => {
    expect(
      normalizeEvent({
        ...base,
        ticketStatus: 'NOT_YET',
        ticketSaleStartsAt: '2027-01-01T10:00:00.000Z',
      }),
    ).toMatchObject({
      ticketStatus: 'NOT_YET',
      ticketSaleStartsAt: '2027-01-01T10:00:00.000Z',
    });
    expect(
      normalizeEvent({ ...base, ticketStatus: 'MAYBE' as never }).ticketStatus,
    ).toBeNull();
    expect(normalizeEvent(base)).toMatchObject({
      ticketStatus: null,
      ticketSaleStartsAt: null,
    });
  });
});
