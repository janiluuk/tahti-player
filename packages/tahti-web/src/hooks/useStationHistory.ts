import { useEffect, useState } from 'react';

import { fetchStationHistory, type StationPlay } from '../api/radio-shows';
import { usePolling } from './usePolling';

/** What a station's programme page reported over the last week, from the
 * API, refreshed every minute. Empty when Tahti cannot read the station. */
export function useStationHistory(
  programmingUrl: string | null | undefined,
): StationPlay[] {
  const [answer, setAnswer] = useState<{
    url: string;
    plays: StationPlay[];
  } | null>(null);

  const load = () => {
    if (!programmingUrl) {
      return;
    }
    const url = programmingUrl;
    void fetchStationHistory(url).then((plays) => setAnswer({ url, plays }));
  };

  useEffect(load, [programmingUrl]);
  usePolling(load, 60_000);

  return answer && answer.url === programmingUrl ? answer.plays : [];
}
