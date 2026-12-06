import places from './finlandRegionPlaces.json';

export const FINLAND_REGIONS = [
  'uusimaa',
  'varsinais-suomi',
  'satakunta',
  'kanta-hame',
  'pirkanmaa',
  'paijat-hame',
  'kymenlaakso',
  'etela-karjala',
  'etela-savo',
  'pohjois-savo',
  'pohjois-karjala',
  'keski-suomi',
  'etela-pohjanmaa',
  'pohjanmaa',
  'keski-pohjanmaa',
  'pohjois-pohjanmaa',
  'kainuu',
  'lappi',
  'ahvenanmaa',
] as const;

export type FinlandRegion = (typeof FINLAND_REGIONS)[number];

const PLACES: Record<FinlandRegion, string[]> = places;

const REGION_BY_PLACE = new Map<string, FinlandRegion>(
  FINLAND_REGIONS.flatMap((region) =>
    PLACES[region].map(
      (place) => [normalizePlace(place.replace(/_/g, ' ')), region] as const,
    ),
  ),
);

function normalizePlace(value: string): string {
  return value.normalize('NFC').trim().toLocaleLowerCase('fi');
}

export function regionForPlace(
  place: string | null | undefined,
): FinlandRegion | null {
  if (!place) {
    return null;
  }
  for (const part of place.split(/[,/]/)) {
    const name = normalizePlace(part.replace(/\b\d{5}\b/g, ''));
    const region = REGION_BY_PLACE.get(name);
    if (region) {
      return region;
    }
  }
  return null;
}

export function isFinlandRegion(value: unknown): value is FinlandRegion {
  return (FINLAND_REGIONS as readonly unknown[]).includes(value);
}
