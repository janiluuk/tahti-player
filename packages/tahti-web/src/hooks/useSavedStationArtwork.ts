import { useEffect } from 'react';

import { lookupStationByUrl, searchStations } from '../api/radio-sources';
import {
  useListenerWidgetsStore,
  type SavedBrowserStation,
} from '../stores/listenerWidgetsStore';

const tried = new Set<string>();

/** A logo for a saved station that has none: the Radio Browser entry for
 * its stream, else the best-voted station with the same name. */
export async function findStationArtwork(
  station: Pick<SavedBrowserStation, 'name' | 'streamUrl'>,
): Promise<string | null> {
  const byUrl = await lookupStationByUrl(station.streamUrl);
  if (byUrl?.favicon) {
    return byUrl.favicon;
  }
  const name = station.name.trim().toLowerCase();
  if (!name) {
    return null;
  }
  const matches = await searchStations({
    name: station.name,
    limit: 10,
    order: 'votes',
  });
  const same = matches.find(
    (match) => match.favicon && match.name.trim().toLowerCase() === name,
  );
  return same?.favicon ?? null;
}

/** Fills in missing logos for the listener's saved stations, once per
 * station per visit, and keeps the result with the station. */
export function useSavedStationArtwork(stations: SavedBrowserStation[]) {
  const save = useListenerWidgetsStore((s) => s.addSavedBrowserStation);
  useEffect(() => {
    for (const station of stations) {
      if (station.favicon || tried.has(station.id)) {
        continue;
      }
      tried.add(station.id);
      void findStationArtwork(station).then((favicon) => {
        if (favicon?.startsWith('https://')) {
          save({ ...station, favicon });
        }
      });
    }
  }, [stations, save]);
}

export function resetSavedStationArtworkForTests() {
  tried.clear();
}
