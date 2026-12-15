import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  Clock3Icon,
  ListIcon,
  MapPinIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  EditIconButton,
  ImageReveal,
  MediaArtwork,
  SegmentedControl,
} from '@tahti-player/ui';

import { PageEmpty } from '../../../components/PageStates';
import {
  formatScheduleDay,
  formatScheduleTimeRange,
  formatScheduleWindow,
} from '../../../lib/scheduleTime';
import { type ScheduleCard } from './schedule-helpers';

function viewOptions(t: TFunction<['web', 'studio']>) {
  return [
    {
      id: 'cards',
      label: t('studio:studioStringsBatch37.cardView'),
      icon: <CalendarDaysIcon size={14} aria-hidden />,
    },
    {
      id: 'list',
      label: t('studio:studioStringsBatch37.listView'),
      icon: <ListIcon size={14} aria-hidden />,
    },
  ] as const;
}

export function ScheduledTimes({
  items,
  onEdit,
  onAdd,
}: {
  items: ScheduleCard[];
  onEdit: () => void;
  onAdd?: () => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [selectedShow, setSelectedShow] = useState<ScheduleCard | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');

  return (
    <section className="border-border bg-background-secondary/40 overflow-hidden rounded-xl border shadow-sm">
      <header className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <CalendarDaysIcon
            size={18}
            className="text-primary-strong"
            aria-hidden
          />
          <h2 className="font-display font-bold">
            {t('studio:scheduledTimes.yourNextBroadcasts')}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl
            aria-label={t('studio:scheduledTimes.scheduleView')}
            iconOnly
            options={viewOptions(t)}
            value={viewMode}
            onChange={setViewMode}
          />
          <span className="text-foreground-secondary text-xs">{timezone}</span>
        </div>
      </header>
      {items.length === 0 ? (
        <div className="px-4 py-5">
          <PageEmpty
            title={t('studio:empties.nothingScheduledYet')}
            description={t('studio:empties.pickALocalDateAndTime')}
            action={
              onAdd ? (
                <Button size="sm" variant="secondary" onClick={onAdd}>
                  <CalendarPlusIcon size={16} aria-hidden />
                  {t('studio:emptyActions.addBroadcast')}
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <ol
          data-testid="scheduled-times-list"
          className={
            viewMode === 'list'
              ? 'divide-border divide-y'
              : 'grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          {items
            .slice(0, viewMode === 'list' ? undefined : 3)
            .map((item, index) => (
              <li
                key={item.id}
                className={
                  viewMode === 'list'
                    ? 'bg-background overflow-hidden'
                    : 'bg-background border-border overflow-hidden rounded-lg border'
                }
              >
                <div className="relative h-24 w-full" aria-hidden>
                  <MediaArtwork
                    src={item.backdropUrl ?? item.artworkUrl ?? undefined}
                    alt=""
                    seed={item.id}
                    size="fill"
                    imageReveal={false}
                    className="rounded-none"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                </div>
                <div className={viewMode === 'list' ? 'p-3' : 'p-4'}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-primary-strong shrink-0 text-xs font-bold tracking-wide uppercase">
                        {index === 0
                          ? t('studio:uiStringsBatch41.nextBroadcast')
                          : t('studio:uiStringsBatch41.upcomingBroadcast', {
                              position: index + 1,
                            })}
                      </span>
                      <Button
                        type="button"
                        variant="text"
                        className="text-primary-strong h-auto min-w-0 justify-start truncate p-0 text-left text-sm font-semibold pointer-coarse:min-h-11"
                        onClick={() => setSelectedShow(item)}
                      >
                        {item.title}
                      </Button>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.visibility === 'FAN_ONLY' ? (
                        <span className="text-foreground-secondary text-[10px] uppercase">
                          {t('studio:scheduledTimes.fansOnly')}
                        </span>
                      ) : null}
                      {index === 0 ? (
                        <EditIconButton
                          variant="text"
                          label={t('studio:scheduledTimes.editNextBroadcast')}
                          onClick={onEdit}
                        />
                      ) : null}
                    </div>
                  </div>
                  <div className="text-foreground-secondary mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDaysIcon size={13} aria-hidden />
                      {formatScheduleDay(item.startAt)}
                    </span>
                    <span className="text-foreground inline-flex items-center gap-1 font-medium">
                      <Clock3Icon size={13} aria-hidden />
                      {formatScheduleTimeRange(item.startAt, item.endAt)}
                    </span>
                  </div>
                  {item.location ? (
                    <p className="text-foreground-secondary mt-2 flex items-center gap-1 truncate text-xs">
                      <MapPinIcon size={13} aria-hidden />
                      {item.location}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
        </ol>
      )}
      <Dialog.Root
        isOpen={selectedShow !== null}
        onClose={() => setSelectedShow(null)}
        className="max-w-xl"
      >
        {selectedShow ? (
          <>
            <div className="border-border bg-background-secondary relative -mx-6 -mt-6 mb-5 h-40 overflow-hidden border-b">
              {selectedShow.backdropUrl || selectedShow.artworkUrl ? (
                <ImageReveal
                  src={
                    selectedShow.backdropUrl ?? selectedShow.artworkUrl ?? ''
                  }
                  alt=""
                  className="h-full w-full"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            </div>
            <Dialog.Title>{selectedShow.title}</Dialog.Title>
            <Dialog.Description>
              {selectedShow.tagline ??
                t('studio:studioStringsBatch37.upcomingBroadcast')}
              {selectedShow.episodeNumber != null
                ? t('studio:studioStringsBatch37.episodeNumberSuffix', {
                    number: selectedShow.episodeNumber,
                  })
                : ''}
            </Dialog.Description>
            <div className="mt-4 flex flex-col gap-4">
              {selectedShow.artworkUrl ? (
                <ImageReveal
                  src={selectedShow.artworkUrl}
                  alt=""
                  className="size-24 rounded-lg"
                />
              ) : null}
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-foreground-secondary block text-xs uppercase">
                    {t('studio:scheduledTimes.when')}
                  </span>
                  {formatScheduleWindow(
                    selectedShow.startAt,
                    selectedShow.endAt,
                  )}
                </div>
                {selectedShow.location ? (
                  <div>
                    <span className="text-foreground-secondary block text-xs uppercase">
                      {t('studio:scheduledTimes.location')}
                    </span>
                    {selectedShow.location}
                  </div>
                ) : null}
              </div>
              {selectedShow.description ? (
                <p className="text-foreground-secondary text-sm leading-relaxed">
                  {selectedShow.description}
                </p>
              ) : (
                <p className="text-foreground-secondary text-sm">
                  {t('studio:scheduledTimes.showDetailsWillAppearHere')}
                </p>
              )}
            </div>
            <Dialog.Actions>
              {selectedShow.showId ? (
                <ButtonLink
                  to="/studio/shows/$id"
                  params={{ id: selectedShow.showId }}
                  onClick={() => setSelectedShow(null)}
                  variant="secondary"
                >
                  {t('studio:scheduledTimes.openShow')}
                </ButtonLink>
              ) : null}
              <Dialog.Close>{t('studio:scheduledTimes.close')}</Dialog.Close>
            </Dialog.Actions>
          </>
        ) : null}
      </Dialog.Root>
    </section>
  );
}
