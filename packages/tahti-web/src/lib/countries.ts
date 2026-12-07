import { dateLocaleTag } from './locale';

/** ISO 3166-1 alpha-2 codes for the countries listeners/artists most
 * commonly sign up from. Not exhaustive — good enough for a profile field
 * that's optional and editable later, without shipping all ~249 entries. */
const COUNTRY_CODES = [
  'FI',
  'SE',
  'NO',
  'DK',
  'IS',
  'EE',
  'LV',
  'LT',
  'DE',
  'NL',
  'BE',
  'FR',
  'GB',
  'IE',
  'ES',
  'PT',
  'IT',
  'CH',
  'AT',
  'PL',
  'CZ',
  'SK',
  'HU',
  'RO',
  'BG',
  'GR',
  'HR',
  'SI',
  'UA',
  'RU',
  'US',
  'CA',
  'MX',
  'BR',
  'AR',
  'CL',
  'CO',
  'AU',
  'NZ',
  'JP',
  'KR',
  'CN',
  'IN',
  'SG',
  'ID',
  'PH',
  'TH',
  'VN',
  'ZA',
  'NG',
  'KE',
  'EG',
  'IL',
  'TR',
  'AE',
] as const;

/** Names come from `Intl.DisplayNames` in the current UI language. */
export const COUNTRIES: { code: string; name: string }[] = COUNTRY_CODES.map(
  (code) => ({
    code,
    get name() {
      return localCountryName(code);
    },
  }),
);

function localCountryName(code: string): string {
  try {
    return (
      new Intl.DisplayNames([dateLocaleTag()], { type: 'region' }).of(code) ??
      code
    );
  } catch {
    return code;
  }
}

/** ISO 3166-1 alpha-2 code → regional indicator flag emoji (e.g. "FI" → "🇫🇮"). */
export function flagEmoji(code: string | null | undefined): string {
  if (!code || code.length !== 2) {
    return '';
  }
  const upper = code.toUpperCase();
  return [...upper]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join('');
}

/** Country name for a code, falling back to the code itself if unknown. */
export function countryName(code: string | null | undefined): string {
  if (!code) {
    return '';
  }
  return localCountryName(code.toUpperCase());
}

/** "🇫🇮 Finland" — flag + name, for display labels and select options. */
export function countryFlagAndName(code: string | null | undefined): string {
  if (!code) {
    return '';
  }
  return `${flagEmoji(code)} ${countryName(code)}`.trim();
}

/** One place label for an artist everywhere: "Helsinki, Finland", the city
 * alone when it already names the country, or the country alone. */
export function artistPlaceLabel(place: {
  defaultLocation?: string | null;
  countryCode?: string | null;
}): string | null {
  const city = place.defaultLocation?.trim() ?? '';
  const country = countryName(place.countryCode);
  if (!city) {
    return country || null;
  }
  if (!country || city.toLowerCase().includes(country.toLowerCase())) {
    return city;
  }
  return `${city}, ${country}`;
}
