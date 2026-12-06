import { Link } from '@tanstack/react-router';
import {
  CalendarDaysIcon,
  CalendarIcon,
  CalendarPlusIcon,
  DiscIcon,
  MicIcon,
  PartyPopperIcon,
  RadioIcon,
  RadioTowerIcon,
  RepeatIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Badge,
  ButtonLink,
  FilterChips,
  HubCards,
  ViewShell,
  type HubCardItem,
} from '@tahti-player/ui';

import { fetchMyEvents } from '../../api/events';
import { fetchMyListeningParties } from '../../api/listening-parties';
import { fetchShowSchedule } from '../../api/shows/series';
import { renderHubLink } from '../../components/HubLink';
import { PageEmpty, PageLoading } from '../../components/PageStates';
import { StreamManagerPanel } from '../../components/StreamManagerPanel';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { usePlayChannelInPlayer } from '../../hooks/usePlayChannelInPlayer';
import {
  buildBroadcastAgenda,
  type AgendaItem,
  type AgendaKind,
} from '../../lib/broadcastAgenda';
import { isHumanLive } from '../../lib/channelLive';
import { formatScheduleWindow } from '../../lib/scheduleTime';
import { useAuthStore } from '../../stores/authStore';

export function studioBroadcastItems(
  t: TFunction<['web', 'studio']>,
): HubCardItem[] {
  return [
    {
      id: 'schedule',
      href: '/studio/schedule',
      icon: CalendarDaysIcon,
      title: t('studio:studioBroadcastViewMore.schedule'),
      description: t('studio:studioBroadcastViewMore.yourChannelSWeekShows'),
    },
    {
      id: 'shows',
      href: '/studio/shows',
      icon: MicIcon,
      title: t('studio:studioBroadcastViewMore.shows'),
      description: t(
        'studio:studioBroadcastViewMore.recurringShowsTheirEpisodesAnd',
      ),
    },
    {
      id: 'events',
      href: '/studio/schedule?show=events',
      icon: CalendarIcon,
      title: t('studio:studioBroadcastViewMore.events'),
      description: t('studio:studioBroadcastViewMore.gigsAndHappeningsOnYour'),
    },
    {
      id: 'parties',
      href: '/studio/schedule?show=parties',
      icon: PartyPopperIcon,
      title: t('studio:studioBroadcastViewMore.listeningParties'),
      description: t('studio:studioBroadcastViewMore.premiereAReleaseWithYour'),
    },
    {
      id: 'radio',
      href: '/studio/channel/settings',
      icon: RepeatIcon,
      title: t('studio:studioBroadcastView.radio247'),
      description: t('studio:studioBroadcastViewMore.whatYourChannelPlaysWhen'),
    },
    {
      id: 'recordings',
      href: '/studio/recordings',
      icon: DiscIcon,
      title: t('studio:studioBroadcastViewMore.recordings'),
      description: t(
        'studio:studioBroadcastViewMore.pastBroadcastsReadyToPublish',
      ),
    },
    {
      id: 'tahti-radio',
      href: '/studio/channel/radio',
      icon: RadioIcon,
      title: 'Tahti Radio',
      description: t('studio:studioBroadcastViewMore.bookASlotOnThe'),
    },
  ];
}

const KIND_LABEL_KEYS = {
  show: 'studio:studioBroadcastView.kindShow',
  event: 'studio:studioBroadcastView.kindEvent',
  party: 'studio:studioBroadcastView.kindParty',
} as const satisfies Record<AgendaKind, string>;

const EMPTY_CREATE = {
  event: { to: '/studio/events/new', label: 'studio:emptyActions.addEvent' },
  party: {
    to: '/studio/listening-parties/new',
    label: 'studio:emptyActions.scheduleParty',
  },
  all: { to: '/studio/schedule', label: 'studio:emptyActions.addBroadcast' },
} as const;

function filters(t: TFunction<['web', 'studio']>) {
  return [
    { id: 'all', label: t('studio:studioBroadcastView.filterAll') },
    { id: 'show', label: t('studio:studioBroadcastViewMore.shows') },
    { id: 'event', label: t('studio:studioBroadcastViewMore.events') },
    { id: 'party', label: t('studio:studioBroadcastViewMore.parties') },
  ];
}

const formatStart = (iso: string) => formatScheduleWindow(iso);

function AgendaRow({ item }: { item: AgendaItem }) {
  const { t } = useTranslation(['web', 'studio']);
  return (
    <li>
      <Link
        to={item.to}
        params={item.params as never}
        className="hover:bg-background-secondary flex min-w-0 items-center gap-3 rounded-lg px-2 py-2"
        data-testid="broadcast-agenda-row"
      >
        <Badge variant="pill" color={item.live ? 'red' : 'secondary'}>
          {item.live
            ? t('studio:studioBroadcastView.live')
            : t(KIND_LABEL_KEYS[item.kind])}
        </Badge>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{item.title}</span>
          {item.place ? (
            <span className="text-foreground-secondary truncate text-xs">
              {item.place}
            </span>
          ) : null}
        </span>
        <time
          dateTime={item.startAt}
          className="text-foreground-secondary shrink-0 text-xs tabular-nums"
        >
          {formatStart(item.startAt)}
        </time>
      </Link>
    </li>
  );
}

export function StudioBroadcastView() {
  const { t } = useTranslation(['web', 'studio']);
  const channel = useAuthStore((state) => state.user?.channel);
  const live = isHumanLive(channel);
  const { isPlaying: listeningInPlayer, toggle: toggleListenInPlayer } =
    usePlayChannelInPlayer(channel?.slug);
  const [agenda, setAgenda] = useState<AgendaItem[] | null>(null);
  const [filter, setFilter] = useState('all');
  const emptyCreate =
    filter === 'event' || filter === 'party'
      ? EMPTY_CREATE[filter]
      : EMPTY_CREATE.all;

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchShowSchedule(),
      fetchMyEvents(),
      fetchMyListeningParties(),
    ]).then(([shows, events, parties]) => {
      if (!cancelled) {
        setAgenda(
          buildBroadcastAgenda({
            shows: shows.data.scheduledShows,
            events: events.data,
            parties: parties.data,
          }),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const shown =
    agenda?.filter((item) => filter === 'all' || item.kind === filter) ?? [];

  return (
    <StudioGate>
      <div className="studio-page-layout mx-auto flex max-w-4xl flex-col gap-4 px-1 py-2">
        <ViewShell
          title={t('studio:studioBroadcastView.broadcast')}
          classes={{ root: 'px-0 pt-0', content: 'gap-5' }}
        >
          <div
            data-testid="broadcast-air-banner"
            data-live={live || undefined}
            className="border-border bg-background-secondary/50 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
          >
            <span className="flex items-center gap-3">
              <span
                aria-hidden
                className={
                  live
                    ? 'bg-accent-red size-3 animate-pulse rounded-full'
                    : 'bg-foreground-secondary/40 size-3 rounded-full'
                }
              />
              <span className="flex flex-col">
                <span className="text-base font-bold">
                  {live
                    ? t('studio:studioBroadcastViewStates.onAir')
                    : t('studio:studioBroadcastViewStates.offAir')}
                </span>
                <span className="text-foreground-secondary text-xs">
                  {live
                    ? t('studio:studioBroadcastViewStates.youAreLiveOnYour')
                    : t('studio:studioBroadcastViewStates.your247RadioPlays')}
                </span>
              </span>
            </span>
            <ButtonLink to="/studio/go-live" className="gap-1.5">
              <RadioTowerIcon size={16} aria-hidden />
              {live
                ? t('studio:studioBroadcastViewStates.openTheGreenRoom')
                : t('studio:studioBroadcastViewStates.goLive')}
            </ButtonLink>
          </div>
          {channel?.slug ? (
            <section data-testid="broadcast-stream-manager">
              <StreamManagerPanel
                slug={channel.slug}
                channelState={channel.state ?? 'OFFLINE'}
                isPlaying={listeningInPlayer}
                onPlaybackToggle={toggleListenInPlayer}
              />
            </section>
          ) : null}
          <StudioPanel
            title={t('studio:studioBroadcastView.comingUp')}
            description={t(
              'studio:studioBroadcastView.showsEventsAndListeningParties',
            )}
          >
            <div className="flex flex-col gap-3">
              <FilterChips
                aria-label={t('studio:studioBroadcastView.agendaFilter')}
                items={filters(t)}
                selected={filter}
                onChange={setFilter}
              />
              {agenda === null ? (
                <PageLoading />
              ) : shown.length === 0 ? (
                <PageEmpty
                  title={t('studio:empties.nothingComingUp')}
                  description={t('studio:empties.scheduleAShowAddAnEvent')}
                  action={
                    <ButtonLink
                      to={emptyCreate.to}
                      size="sm"
                      variant="secondary"
                    >
                      <CalendarPlusIcon size={16} aria-hidden />
                      {t(emptyCreate.label)}
                    </ButtonLink>
                  }
                />
              ) : (
                <ul
                  aria-label={t('studio:studioBroadcastView.comingUp')}
                  className="flex flex-col"
                >
                  {shown.slice(0, 12).map((item) => (
                    <AgendaRow key={item.id} item={item} />
                  ))}
                </ul>
              )}
            </div>
          </StudioPanel>
          <HubCards
            aria-label={t('studio:studioBroadcastView.broadcastTools')}
            items={studioBroadcastItems(t)}
            renderLink={renderHubLink}
          />
        </ViewShell>
      </div>
    </StudioGate>
  );
}
