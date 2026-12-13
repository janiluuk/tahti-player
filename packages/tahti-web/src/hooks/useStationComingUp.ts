import { useEffect, useState } from 'react';

import {
  fetchStationComingUp,
  type StationProgramme,
} from '../api/radio-shows';
import { usePolling } from './usePolling';

/** A station's next programmes from its schedule feed, refreshed every
 * five minutes. Empty when Tahti cannot read the station's schedule. */
export function useStationComingUp(
  programmingUrl: string | null | undefined,
): StationProgramme[] {
  const [answer, setAnswer] = useState<{
    url: string;
    programmes: StationProgramme[];
  } | null>(null);

  const load = () => {
    if (!programmingUrl) {
      return;
    }
    const url = programmingUrl;
    void fetchStationComingUp(url).then((programmes) =>
      setAnswer({ url, programmes }),
    );
  };

  useEffect(load, [programmingUrl]);
  usePolling(load, 300_000);

  const now = Date.now();
  return answer && answer.url === programmingUrl
    ? answer.programmes.filter(
        (programme) =>
          new Date(programme.endsAt ?? programme.startsAt).getTime() > now,
      )
    : [];
}
