import { DiscIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Popover, Select, Toggle } from '@tahti-player/ui';

import { KEY_NOTATIONS, type KeyNotation } from '../../lib/musicalKey';
import {
  BPM_TOLERANCES,
  useDjPrefsStore,
  type BpmTolerance,
} from '../../stores/djPrefsStore';

export function DjSettingsPopover() {
  const { t } = useTranslation(['web', 'library']);
  const keyNotation = useDjPrefsStore((state) => state.keyNotation);
  const setKeyNotation = useDjPrefsStore((state) => state.setKeyNotation);
  const bpmTolerance = useDjPrefsStore((state) => state.bpmTolerance);
  const setBpmTolerance = useDjPrefsStore((state) => state.setBpmTolerance);
  const halfDouble = useDjPrefsStore((state) => state.halfDouble);
  const setHalfDouble = useDjPrefsStore((state) => state.setHalfDouble);
  const colorCoding = useDjPrefsStore((state) => state.colorCoding);
  const setColorCoding = useDjPrefsStore((state) => state.setColorCoding);
  return (
    <Popover
      anchor="bottom end"
      panelClassName="w-80"
      tooltip={{ content: t('library:djSettings.djSettings'), side: 'top' }}
      trigger={
        <Button
          size="icon-sm"
          variant="text"
          aria-label={t('library:djSettings.djSettings')}
        >
          <DiscIcon size={14} aria-hidden />
        </Button>
      }
    >
      <div className="flex flex-col gap-3" data-testid="dj-settings">
        <p className="text-sm font-semibold">
          {t('library:djSettings.djSettings')}
        </p>
        <Select
          label={t('library:djSettings.keyNotation')}
          description={t('library:djSettings.howKeysShowInThe')}
          options={[...KEY_NOTATIONS]}
          value={keyNotation}
          onValueChange={(value) => setKeyNotation(value as KeyNotation)}
        />
        <Select
          label={t('library:djSettings.tempoRangeForMixableTracks')}
          description={t('library:djSettings.howFarATrackS')}
          options={BPM_TOLERANCES.map((value) => ({
            id: String(value),
            label: `±${value}%`,
          }))}
          value={String(bpmTolerance)}
          onValueChange={(value) =>
            setBpmTolerance(Number(value) as BpmTolerance)
          }
        />
        <Toggle
          label={t('library:djSettings.countHalfAndDoubleTempo')}
          showLabel
          labelPosition="start"
          description={t('library:djSettings.a70BpmTrackThen')}
          checked={halfDouble}
          onChange={setHalfDouble}
        />
        <Toggle
          label={t('library:djSettings.colorCoding')}
          showLabel
          labelPosition="start"
          description={t('library:djSettings.colorCodingHint')}
          checked={colorCoding}
          onChange={setColorCoding}
        />
      </div>
    </Popover>
  );
}
