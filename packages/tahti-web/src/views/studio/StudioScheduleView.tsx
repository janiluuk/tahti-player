import { useNavigate, useSearch } from '@tanstack/react-router';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  FilterChips,
  ImageReveal,
  ViewShell,
} from '@tahti-player/ui';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  CREATE_ACTION_CLASS,
  CreateActionLabel,
} from '../../components/CreateActionLabel';
import { RestrictionNotice } from '../../components/RestrictionNotice';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { formatScheduleWindow } from '../../lib/scheduleTime';
import { endAtFor } from './schedule/schedule-helpers';
import { ScheduleAnalytics } from './schedule/ScheduleAnalytics';
import { ScheduledTimes } from './schedule/ScheduledTimes';
import { ScheduleEditorDialog } from './schedule/ScheduleEditorDialog';
import { useScheduleForm } from './schedule/useScheduleForm';
import { StudioEventsSection } from './StudioEventsSection';
import { StudioListeningPartiesSection } from './StudioListeningPartiesSection';

export type ScheduleShow = 'broadcasts' | 'events' | 'parties';
export const scheduleShow = (value: unknown): ScheduleShow =>
  value === 'events' || value === 'parties' ? value : 'broadcasts';

function showFilters(t: TFunction<['web', 'studio']>) {
  return [
    {
      id: 'broadcasts',
      label: t('studio:studioScheduleView.filterBroadcasts'),
    },
    { id: 'events', label: t('studio.events') },
    { id: 'parties', label: t('studio.listeningParties') },
  ];
}

const CREATE_LINKS = {
  events: {
    to: '/studio/events/new',
    labelKey: 'studio:studioEvents.addEvent',
  },
  parties: {
    to: '/studio/listening-parties/new',
    labelKey: 'studio:studioListeningParties.schedule',
  },
} as const;

/** Broadcasts, events and listening parties on one page, one filter at a
 * time (`?show=events|parties`). */
export function StudioScheduleView() {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    show?: string;
    tab?: string;
  };
  const show = scheduleShow(search.show);
  const form = useScheduleForm();

  return (
    <StudioGate>
      <div className="studio-page-layout mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2">
        <ViewShell
          title={t('studio:studioScheduleView.schedule')}
          classes={{ root: 'px-0 pt-0', content: 'gap-5' }}
          actions={
            show === 'broadcasts' ? (
              <Button
                size="sm"
                className={CREATE_ACTION_CLASS}
                onClick={() => form.setEditorOpen(true)}
              >
                <CreateActionLabel
                  label={t('studio:uxFollowupsStudio.scheduleBroadcast')}
                />
              </Button>
            ) : (
              <ButtonLink
                to={CREATE_LINKS[show].to}
                size="sm"
                className={CREATE_ACTION_CLASS}
              >
                <CreateActionLabel label={t(CREATE_LINKS[show].labelKey)} />
              </ButtonLink>
            )
          }
        >
          <FilterChips
            aria-label={t('studio:studioScheduleView.filterLabel')}
            data-testid="schedule-show-filter"
            items={showFilters(t)}
            selected={show}
            onChange={(next) =>
              void navigate({
                to: '/studio/schedule',
                search: () => {
                  const value = scheduleShow(next);
                  return value === 'broadcasts' ? {} : { show: value };
                },
                replace: true,
              })
            }
          />
          {show === 'events' ? (
            <StudioEventsSection />
          ) : show === 'parties' ? (
            <StudioListeningPartiesSection />
          ) : (
            <ScheduleBroadcasts form={form} />
          )}
        </ViewShell>
      </div>
    </StudioGate>
  );
}

function ScheduleBroadcasts({
  form,
}: {
  form: ReturnType<typeof useScheduleForm>;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    shows,
    scheduledShows,
    scheduledTimes,
    pendingCancel,
    setPendingCancel,
    cancelEpisode,
    openEditor,
    setEditorOpen,
  } = form;

  return (
    <>
      <RestrictionNotice type="LIVE_SHOW_BOOKING" />
      <ScheduledTimes
        items={scheduledTimes}
        onEdit={openEditor}
        onAdd={() => setEditorOpen(true)}
      />

      {scheduledShows.length > 0 ? (
        <StudioPanel
          title={t('studio:studioScheduleView.scheduledShowEpisodes')}
          description={t(
            'studio:studioScheduleView.oneOffAndRecurringEpisodes',
          )}
        >
          <ul className="divide-border divide-y">
            {scheduledShows.map((show) => {
              const endAt = endAtFor(
                show.startAt,
                shows.find((series) => series.id === show.seriesId)
                  ?.intervalHours,
              );
              return (
                <li
                  key={show.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {show.artworkUrl ? (
                      <ImageReveal
                        src={show.artworkUrl}
                        alt=""
                        className="size-16 shrink-0 rounded-lg"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {show.title}
                        {show.episodeNumber != null
                          ? t(
                              'studio:studioStringsBatch37.episodeNumberSuffix',
                              {
                                number: show.episodeNumber,
                              },
                            )
                          : ''}
                      </p>
                      <p className="text-foreground-secondary text-xs">
                        {formatScheduleWindow(show.startAt, endAt)}
                        {show.venue ? ` · ${show.venue}` : ''}
                        {show.location ? `, ${show.location}` : ''}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="text"
                    onClick={() => setPendingCancel(show)}
                  >
                    {t('studio:studioScheduleView.cancel')}
                  </Button>
                </li>
              );
            })}
          </ul>
        </StudioPanel>
      ) : null}

      <ConfirmDialog
        destructive
        isOpen={pendingCancel !== null}
        title={
          pendingCancel?.title
            ? t('studio:studioSchedule.cancelTitleNamed', {
                title: pendingCancel.title,
              })
            : t('studio:studioSchedule.cancelTitle')
        }
        description={t('studio:studioSchedule.cancelDescription')}
        confirmLabel={t('studio:studioSchedule.cancelConfirm')}
        onCancel={() => setPendingCancel(null)}
        onConfirm={() => {
          const target = pendingCancel;
          setPendingCancel(null);
          if (target) {
            void cancelEpisode(target.id);
          }
        }}
      />

      <ScheduleAnalytics />
      <ScheduleEditorDialog form={form} />
    </>
  );
}
