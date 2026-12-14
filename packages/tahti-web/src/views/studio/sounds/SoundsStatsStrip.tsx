import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button } from '@tahti-player/ui';

import type { StudioSoundsState } from './useStudioSoundsState';

function formatDuration(
  totalSec: number,
  t: TFunction<['web', 'studio']>,
): string {
  if (totalSec <= 0) {
    return t('studio:library.soundsDurationMin', { minutes: 0 });
  }
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.round((totalSec % 3600) / 60);
  if (hours <= 0) {
    return t('studio:library.soundsDurationMin', { minutes });
  }
  return minutes > 0
    ? t('studio:library.soundsDurationHoursMin', { hours, minutes })
    : t('studio:library.soundsDurationHours', { hours });
}

function StatPill({
  label,
  color = 'secondary',
  onClick,
}: {
  label: string;
  color?: 'secondary' | 'green' | 'cyan' | 'yellow' | 'orange' | 'red';
  onClick?: () => void;
}) {
  const pill = (
    <Badge variant="pill" color={color}>
      {label}
    </Badge>
  );
  if (!onClick) {
    return <li>{pill}</li>;
  }
  return (
    <li>
      <Button
        type="button"
        variant="plain"
        size="flexible"
        className="min-h-8 rounded-full p-0 active:scale-100 md:min-h-0"
        onClick={onClick}
      >
        {pill}
      </Button>
    </li>
  );
}

/** Library totals for Studio → Tracks: pills in the panel’s top-right. */
export function SoundsStatsStrip({ state }: { state: StudioSoundsState }) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    stats,
    total,
    items,
    setVisibilityFilter,
    setStatusFilter,
    setFiltersOpen,
  } = state;
  if (!stats && total === 0 && items.length === 0) {
    return null;
  }
  const row = stats ?? {
    total,
    durationSec: 0,
    publicCount: 0,
    privateCount: 0,
    processingCount: 0,
    errorCount: 0,
    readyCount: 0,
  };

  const applyVisibility = (value: 'public' | 'private') => {
    setFiltersOpen(true);
    setVisibilityFilter(value);
  };
  const applyStatus = (value: 'PROCESSING' | 'ERROR' | 'READY') => {
    setFiltersOpen(true);
    setStatusFilter(value);
  };

  return (
    <ul
      className="flex flex-wrap items-center justify-end gap-1.5"
      aria-live="polite"
      data-testid="sounds-stats-pills"
    >
      <StatPill
        label={t('ambientTrackList.trackCount', { count: row.total })}
        color="secondary"
      />
      {row.durationSec > 0 ? (
        <StatPill
          label={formatDuration(row.durationSec, t)}
          color="secondary"
        />
      ) : null}
      {row.publicCount > 0 || row.privateCount > 0 ? (
        <>
          <StatPill
            label={t('studio:library.soundsStripPublic', {
              count: row.publicCount,
            })}
            color="cyan"
            onClick={() => applyVisibility('public')}
          />
          <StatPill
            label={t('studio:library.soundsStripPrivate', {
              count: row.privateCount,
            })}
            color="secondary"
            onClick={() => applyVisibility('private')}
          />
        </>
      ) : null}
      {row.readyCount > 0 ? (
        <StatPill
          label={t('studio:library.soundsStripReady', {
            count: row.readyCount,
          })}
          color="green"
          onClick={() => applyStatus('READY')}
        />
      ) : null}
      {row.processingCount > 0 ? (
        <StatPill
          label={t('studio:library.soundsStripProcessing', {
            count: row.processingCount,
          })}
          color="yellow"
          onClick={() => applyStatus('PROCESSING')}
        />
      ) : null}
      {row.errorCount > 0 ? (
        <StatPill
          label={t('studio:library.soundsStripFailed', {
            count: row.errorCount,
          })}
          color="red"
          onClick={() => applyStatus('ERROR')}
        />
      ) : null}
    </ul>
  );
}
