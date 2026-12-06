import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

import { useTranslation } from '@tahti-player/i18n';

import type { EnabledInternetRadioPreset } from '../../api/client';
import {
  fetchMyRadioStations,
  type MyRadioStation,
} from '../../api/my-radio-stations';
import { FavoriteStationsRow } from '../radio/FavoriteStationsRow';
import { RadioStationRowActions } from '../radio/RadioStationRowActions';
import { RadioStationsRow } from './RadioStationsRow';
import type { ListenSectionState } from './useListenSections';

/** Listen's Radio block: favourite stations, then the curated, community
 * and the listener's own stations, with the add-station actions. */
export function ListenRadioStations({
  presets,
  setPresets,
  onRetry,
  signedIn,
}: {
  presets: ListenSectionState<EnabledInternetRadioPreset[]>;
  setPresets: Dispatch<SetStateAction<EnabledInternetRadioPreset[]>>;
  onRetry: () => void;
  signedIn: boolean;
}) {
  const { t } = useTranslation('web');
  const [ownStations, setOwnStations] = useState<MyRadioStation[]>([]);

  useEffect(() => {
    if (!signedIn) {
      setOwnStations([]);
      return;
    }
    let cancelled = false;
    void fetchMyRadioStations().then((result) => {
      if (!cancelled) {
        setOwnStations(result.data ?? []);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  return (
    <div className="flex flex-col gap-6" data-testid="radio-stations">
      <FavoriteStationsRow />
      <RadioStationsRow
        presets={presets}
        setPresets={setPresets}
        onRetry={onRetry}
        ownStations={ownStations}
        signedIn={signedIn}
        title={t('radioBrowserDirectoryCardMore.stations')}
        actions={
          <RadioStationRowActions onOwnStationsChange={setOwnStations} />
        }
      />
    </div>
  );
}
