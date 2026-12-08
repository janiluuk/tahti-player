import { describe, expect, it } from 'vitest';

import { artistPlaceLabel } from './countries';

describe('artistPlaceLabel', () => {
  it('names the city and the country once', () => {
    expect(
      artistPlaceLabel({ defaultLocation: 'Helsinki', countryCode: 'FI' }),
    ).toBe('Helsinki, Finland');
    expect(
      artistPlaceLabel({
        defaultLocation: 'Helsinki, Finland',
        countryCode: 'fi',
      }),
    ).toBe('Helsinki, Finland');
  });

  it('falls back to the country name, never a bare code', () => {
    expect(artistPlaceLabel({ defaultLocation: ' ', countryCode: 'FI' })).toBe(
      'Finland',
    );
    expect(artistPlaceLabel({ defaultLocation: 'Tampere' })).toBe('Tampere');
    expect(artistPlaceLabel({})).toBeNull();
  });
});
