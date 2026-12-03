import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Button, Input, SegmentedControl } from '@tahti-player/ui';

import type { StatsPlaysRange } from '../../../api/studio-extras';
import { StudioPanel } from '../../../components/StudioPanel';
import { formatDate, todayUtc } from './helpers';
import type { StatsData } from './useStatsData';

function rangeChips(
  t: TFunction<['web', 'studio']>,
): Array<{ id: StatsPlaysRange; label: string }> {
  return [
    { id: '1', label: t('studio:rangeControls.today') },
    { id: '7', label: t('library.days7') },
    { id: '30', label: t('library.days30') },
    { id: 'all', label: t('studio:rangeControls.allTime') },
    { id: 'custom', label: t('studio:rangeControls.custom') },
  ];
}

export function RangeControls({ state }: { state: StatsData }) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    range,
    setRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    appliedCustom,
    applyCustomRange,
  } = state;

  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl
        className="self-start"
        options={rangeChips(t)}
        value={range}
        onChange={(next) => {
          setRange(next);
          if (next === 'custom' && !customFrom && !customTo) {
            const end = todayUtc();
            const startDate = new Date();
            startDate.setUTCDate(startDate.getUTCDate() - 13);
            const start = startDate.toISOString().slice(0, 10);
            setCustomFrom(start);
            setCustomTo(end);
          }
        }}
        aria-label={t('studio:statsRange.statsTimeRange')}
      />
      {range === 'custom' ? (
        <StudioPanel
          className="!p-4"
          title={t('studio:statsRange.customPeriod')}
        >
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              applyCustomRange();
            }}
          >
            <Input
              type="date"
              label={t('studio:statsRange.from')}
              value={customFrom}
              max={customTo || todayUtc()}
              onChange={(event) => setCustomFrom(event.target.value)}
            />
            <Input
              type="date"
              label={t('studio:statsRange.to')}
              value={customTo}
              min={customFrom || undefined}
              max={todayUtc()}
              onChange={(event) => setCustomTo(event.target.value)}
            />
            <Button
              size="sm"
              disabled={!customFrom || !customTo || customTo < customFrom}
              type="submit"
            >
              {t('studio:statsRange.applyPeriod')}
            </Button>
          </form>
          {appliedCustom ? (
            <p className="text-foreground-secondary mt-2 text-xs">
              Showing {formatDate(appliedCustom.from)} –{' '}
              {formatDate(appliedCustom.to)}
            </p>
          ) : (
            <p className="text-foreground-secondary mt-2 text-xs">
              {t('studio:statsRange.pickDatesAndApplyTo')}
            </p>
          )}
        </StudioPanel>
      ) : null}
    </div>
  );
}
