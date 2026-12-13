import { TAHTI_RADIO_SLUG } from '../api/client';
import { RADIO_STATIONS } from '../content/radioStations';

export type RadioRingStop =
  | { kind: 'channel'; slug: string; name: string }
  | { kind: 'station'; id: string; name: string };

export type RadioRingCurrent =
  | { kind: 'channel'; slug: string; name: string }
  | { kind: 'station'; id: string };

function sameStop(stop: RadioRingStop, current: RadioRingCurrent): boolean {
  if (stop.kind === 'station' && stop.id === TAHTI_RADIO_SLUG) {
    return (
      (current.kind === 'station' && current.id === TAHTI_RADIO_SLUG) ||
      (current.kind === 'channel' && current.slug === TAHTI_RADIO_SLUG)
    );
  }
  return stop.kind === 'channel'
    ? current.kind === 'channel' && current.slug === stop.slug
    : current.kind === 'station' && current.id === stop.id;
}

export function radioStationRing(current?: RadioRingCurrent): RadioRingStop[] {
  const ring: RadioRingStop[] = [
    { kind: 'station', id: TAHTI_RADIO_SLUG, name: 'Tahti Radio' },
    ...RADIO_STATIONS.map((station) => ({
      kind: 'station' as const,
      id: station.id,
      name: station.name,
    })),
  ];
  if (
    current?.kind === 'channel' &&
    !ring.some((stop) => sameStop(stop, current))
  ) {
    ring.unshift(current);
  }
  return ring;
}

export function radioRingNeighbors(
  current: RadioRingCurrent,
): { prev: RadioRingStop; next: RadioRingStop } | null {
  const ring = radioStationRing(current);
  const index = ring.findIndex((stop) => sameStop(stop, current));
  if (index < 0 || ring.length < 2) {
    return null;
  }
  return {
    prev: ring[(index - 1 + ring.length) % ring.length]!,
    next: ring[(index + 1) % ring.length]!,
  };
}
