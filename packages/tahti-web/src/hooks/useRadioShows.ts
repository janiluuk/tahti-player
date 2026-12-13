import { useEffect, useState } from 'react';

import { fetchRadioShows, type RadioShows } from '../api/radio-shows';
import { usePolling } from './usePolling';

/** Tahti Radio's named shows, refreshed every five minutes. */
export function useRadioShows(): RadioShows | null {
  const [shows, setShows] = useState<RadioShows | null>(null);
  const load = () => {
    void fetchRadioShows().then(setShows);
  };
  useEffect(load, []);
  usePolling(load, 300_000);
  return shows;
}
