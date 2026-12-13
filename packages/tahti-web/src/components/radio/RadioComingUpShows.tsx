import { useTranslation } from '@tahti-player/i18n';
import { MediaArtwork } from '@tahti-player/ui';

import type { RadioShowAiring } from '../../api/radio-shows';
import { formatScheduleWindow } from '../../lib/scheduleTime';

const LIST_CLASS =
  'border-border divide-border divide-y overflow-hidden rounded-lg border';

/** Tahti Radio's named shows coming up next, each with its time slot. */
export function RadioComingUpShows({
  airings,
}: {
  airings: RadioShowAiring[];
}) {
  const { t } = useTranslation('web');
  if (airings.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-3" data-testid="radio-coming-up">
      <h2 className="text-base font-bold">{t('radioShows.comingUp')}</h2>
      <ul className={LIST_CLASS}>
        {airings.map((airing) => (
          <li
            key={`${airing.showId}:${airing.startsAt}`}
            className="flex items-center gap-3 px-3 py-2"
          >
            <MediaArtwork
              src={airing.coverUrl ?? undefined}
              alt={airing.name}
              seed={airing.showId}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{airing.name}</p>
              {airing.description ? (
                <p className="text-foreground-secondary truncate text-xs">
                  {airing.description}
                </p>
              ) : null}
            </div>
            <time
              dateTime={airing.startsAt}
              className="text-foreground-secondary shrink-0 font-mono text-xs"
            >
              {formatScheduleWindow(airing.startsAt, airing.endsAt)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
