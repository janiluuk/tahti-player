import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  CalendarDaysIcon,
  CircleHelpIcon,
  HistoryIcon,
  ListOrderedIcon,
  MicIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  ButtonLink,
  Tooltip,
  ViewShell,
  type TabsItem,
} from '@tahti-player/ui';

import {
  fetchRadio,
  fetchRadioFeatureHistory,
  fetchRadioRecentlyPlayed,
  fetchRadioStation,
  TAHTI_RADIO_SLUG,
} from '../api/client';
import {
  fetchMyRadioStations,
  type MyRadioStation,
} from '../api/my-radio-stations';
import type { RadioFeatureHistoryItem } from '../api/radio-public';
import {
  fetchRadioCalendar,
  fetchRadioShowUpcoming,
  type RadioShowUpcomingTrack,
  type StudioShowBooking,
} from '../api/shows';
import type {
  PublicChannel,
  RadioNowPlaying,
  RadioRecentlyPlayedItem,
} from '../api/types';
import { useRotationNowPlaying } from '../components/channel-view/useRotationNowPlaying';
import { RadioStationsRow } from '../components/listen-view/RadioStationsRow';
import { useRadioPresets } from '../components/listen-view/useListenSections';
import {
  CardsRowSkeleton,
  ContentReveal,
  HeroSkeleton,
  PageEmpty,
  PageError,
  PageErrorBanner,
} from '../components/PageStates';
import { FavoriteStationsRow } from '../components/radio/FavoriteStationsRow';
import { RadioBookedShowsPanel } from '../components/radio/RadioBookedShowsPanel';
import { RadioFeaturedPanel } from '../components/radio/RadioFeaturedPanel';
import {
  RadioPlayButton,
  RadioStationActions,
} from '../components/radio/RadioHeroControls';
import {
  formatRadioAgo,
  RadioJustPlayedPanel,
} from '../components/radio/RadioJustPlayedPanel';
import {
  RadioNowPlayingOverlay,
  type RadioOverlayItem,
} from '../components/radio/RadioNowPlayingOverlay';
import { RadioPlayerWidget } from '../components/radio/RadioPlayerWidget';
import { RadioStationRowActions } from '../components/radio/RadioStationRowActions';
import { RadioBookingCalendar } from '../components/RadioBookingCalendar';
import { RadioUpNextPanel } from '../components/RadioUpNextPanel';
import { StationUnavailableNotice } from '../components/StationUnavailableNotice';
import { OnAirBadge } from '../components/tahti/OnAirBadge';
import { TrackInfoDialog, type TrackInfo } from '../components/TrackInfoDialog';
import { usePolling } from '../hooks/usePolling';
import { usePlayerStationNowPlaying } from '../hooks/useStationNowPlaying';
import { hasAccountRole } from '../lib/accountRoles';
import { dateLocaleTag } from '../lib/locale';
import { RADIO_TABS, radioTabFromSearch } from '../lib/radioTabs';
import { useAuthStore } from '../stores/authStore';
import { useLibraryStore } from '../stores/libraryStore';
import { playableFromQueueItem, usePlayerStore } from '../stores/playerStore';

const UPCOMING_WINDOW_DAYS = 14;
const UPCOMING_LIMIT = 8;

function formatShowStart(iso: string): string {
  return new Date(iso).toLocaleString(dateLocaleTag(), {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function RadioView() {
  const { t } = useTranslation('web');
  const [station, setStation] = useState<PublicChannel | null>(null);
  const [relay, setRelay] = useState<RadioNowPlaying | null>(null);
  const [recent, setRecent] = useState<RadioRecentlyPlayedItem[]>([]);
  const [featured, setFeatured] = useState<RadioFeatureHistoryItem[]>([]);
  const [upcoming, setUpcoming] = useState<StudioShowBooking[]>([]);
  const [rotation, setRotation] = useState<RadioShowUpcomingTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [stationError, setStationError] = useState<string | null>(null);
  const [sectionErrors, setSectionErrors] = useState<
    Partial<
      Record<'upcoming' | 'rotation' | 'recent' | 'featured' | 'relay', string>
    >
  >({});
  const [infoTrack, setInfoTrack] = useState<TrackInfo | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [ownStations, setOwnStations] = useState<MyRadioStation[]>([]);
  const radioPresets = useRadioPresets();
  const search = useSearch({ strict: false }) as { tab?: string };
  const activeTab = radioTabFromSearch(search.tab);
  const navigate = useNavigate();
  const selectTab = (index: number) => {
    const next = RADIO_TABS[index];
    if (!next) {
      return;
    }
    void navigate({
      to: '/radio',
      search: next === 'up-next' ? {} : { tab: next },
      replace: true,
    });
  };

  const user = useAuthStore((s) => s.user);
  const signedIn = Boolean(user);
  const canEditPlaylist = hasAccountRole(user, 'BOARD');
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const currentId = usePlayerStore((s) => s.currentId);
  const playerStatus = usePlayerStore((s) => s.status);
  const setPlayerStatus = usePlayerStore((s) => s.setStatus);
  const queue = usePlayerStore((s) => s.queue);
  const restoredPending = usePlayerStore((s) => s.restoredPending);
  const toggleFavoriteChannel = useLibraryStore((s) => s.toggleFavoriteChannel);
  const favorited = useLibraryStore((s) =>
    s.favoriteChannels.some((c) => c.slug === TAHTI_RADIO_SLUG),
  );

  const reloadUpcoming = () => {
    const from = new Date().toISOString();
    const to = new Date(
      Date.now() + UPCOMING_WINDOW_DAYS * 24 * 3600_000,
    ).toISOString();
    void fetchRadioCalendar(from, to, { signedIn }).then((r) => {
      setSectionErrors((current) => ({
        ...current,
        upcoming: r.meta.source === 'api' ? r.meta.reason : undefined,
      }));
      setUpcoming(
        r.data
          .filter((b) => new Date(b.startAt).getTime() > Date.now())
          .sort((a, b) => a.startAt.localeCompare(b.startAt))
          .slice(0, UPCOMING_LIMIT),
      );
    });
  };

  const reloadRotation = () => {
    void fetchRadioShowUpcoming(TAHTI_RADIO_SLUG).then((r) => {
      setSectionErrors((current) => ({
        ...current,
        rotation: r.meta.source === 'api' ? r.meta.reason : undefined,
      }));
      setRotation(r.data);
    });
  };

  const reload = () => {
    setLoading(true);
    void Promise.all([
      fetchRadioStation().then(
        (result) => ({
          result,
          reason:
            result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
        }),
        (err: unknown) => ({
          result: null,
          reason:
            err instanceof Error ? err.message : t('radio.stationFetchFailed'),
        }),
      ),
      fetchRadio(),
      fetchRadioRecentlyPlayed(),
      fetchRadioFeatureHistory(),
    ]).then(([stationRes, memberRelay, recentRes, featuredRes]) => {
      setStation(stationRes.result?.data ?? null);
      setStationError(stationRes.result ? null : stationRes.reason);
      setRelay(memberRelay.data);
      setRecent(recentRes.data);
      setFeatured(featuredRes.data);
      setSectionErrors((current) => ({
        ...current,
        relay:
          memberRelay.meta.source === 'api'
            ? memberRelay.meta.reason
            : undefined,
        recent:
          recentRes.meta.source === 'api' ? recentRes.meta.reason : undefined,
        featured:
          featuredRes.meta.source === 'api'
            ? featuredRes.meta.reason
            : undefined,
      }));
      setLoading(false);
    });
  };

  useEffect(() => {
    reload();
  }, []);

  useEffect(() => {
    reloadUpcoming();
  }, [signedIn]);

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

  usePolling(() => {
    void fetchRadioStation().then((response) => {
      if (response?.data) {
        setStation(response.data);
      }
    });
  }, 30_000);

  const online = Boolean(station?.hlsUrl);
  const { nowPlaying, next: nextTrack } = useRotationNowPlaying(
    TAHTI_RADIO_SLUG,
    station?.nowPlaying ?? null,
    station?.nowPlayingNext,
  );
  const nowPlayingTitle = nowPlaying?.title;

  useEffect(() => {
    reloadRotation();
  }, [nowPlayingTitle]);

  const stationLogo =
    station?.user.avatarUrl ?? station?.nowPlaying?.artworkUrl ?? null;
  const memberLive =
    relay?.live && relay.channel
      ? {
          slug: relay.channel.slug,
          name: relay.channel.displayName ?? relay.channel.slug,
          title: relay.channel.title,
          artworkUrl: relay.channel.artworkUrl ?? null,
        }
      : null;
  const nextRotationTrack = nextTrack ?? rotation[0] ?? null;
  const nextBooking = upcoming[0] ?? null;
  const overlayCurrent: RadioOverlayItem | null = memberLive
    ? {
        title: memberLive.name,
        subtitle: memberLive.title ?? t('radio.liveSet'),
        artworkUrl: memberLive.artworkUrl,
      }
    : nowPlaying
      ? {
          title: nowPlaying.title,
          subtitle: nowPlaying.artistName,
          artworkUrl: nowPlaying.artworkUrl,
        }
      : null;
  const overlayNext: RadioOverlayItem | null =
    !memberLive && nextRotationTrack
      ? {
          title: nextRotationTrack.title,
          subtitle: nextRotationTrack.artistName,
        }
      : nextBooking
        ? {
            title: nextBooking.note ?? nextBooking.displayName,
            subtitle: `${nextBooking.displayName}, ${formatShowStart(nextBooking.startAt)}`,
          }
        : null;
  const TAGLINE = t('radio.tagline');
  const description = [TAGLINE, station?.user.bio]
    .filter((s): s is string => Boolean(s))
    .sort((a, b) => a.length - b.length)[0];

  const radioPlayableId = `radio:${TAHTI_RADIO_SLUG}`;
  const isRadioCurrent = currentId === radioPlayableId;
  // Something else took over the player, typically a track picked from the
  // Just played list; the player then offers a way back to the live rotation.
  const offRotation = Boolean(currentId) && !isRadioCurrent;
  const isRadioPlaying =
    isRadioCurrent &&
    (playerStatus === 'playing' || playerStatus === 'loading');

  const otherQueueItem =
    offRotation && currentId !== restoredPending && playerStatus !== 'idle'
      ? queue.find((item) => item.id === currentId)
      : undefined;
  const otherPlayable = otherQueueItem
    ? playableFromQueueItem(otherQueueItem)
    : null;
  const otherStationNow = usePlayerStationNowPlaying(otherPlayable);
  const otherIsStation = otherPlayable?.kind === 'radio';
  const otherCurrent: RadioOverlayItem | null = otherPlayable
    ? {
        title: otherStationNow?.title ?? otherPlayable.title,
        subtitle: otherStationNow?.artist ?? otherPlayable.artist,
        artworkUrl: otherPlayable.coverUrl ?? null,
      }
    : null;

  const playStation = () => {
    if (isRadioCurrent) {
      setPlayerStatus(isRadioPlaying ? 'paused' : 'playing');
      return;
    }
    void fetchRadioStation().then(({ playable }) => {
      if (playable) {
        play(playable);
      }
    });
  };

  const queueIds = new Set(queue.map((item) => item.id));
  // The API already leaves the current track out, but the player advances to
  // the next track locally before the rotation reloads; drop that head entry
  // so the list never repeats what is playing.
  const rotationHead = rotation[0];
  const upNextRotation =
    nowPlaying &&
    rotationHead &&
    rotationHead.title === nowPlaying.title &&
    rotationHead.artistName === nowPlaying.artistName
      ? rotation.slice(1)
      : rotation;
  const playerTabs: TabsItem[] = [
    {
      id: 'up-next',
      label: t('radio.tabUpNext'),
      icon: <ListOrderedIcon size={14} />,
      count:
        !memberLive && upNextRotation.length > 0
          ? upNextRotation.length
          : undefined,
      content: (
        <RadioUpNextPanel
          onRotation={!memberLive}
          rotation={upNextRotation}
          rotationError={sectionErrors.rotation}
          onRetryRotation={reloadRotation}
        />
      ),
    },
    {
      id: 'shows',
      label: t('radio.tabShows'),
      icon: <CalendarDaysIcon size={14} />,
      count: upcoming.length > 0 ? upcoming.length : undefined,
      content: (
        <RadioBookedShowsPanel
          bookings={upcoming}
          error={sectionErrors.upcoming}
          onRetry={reloadUpcoming}
          onBook={user ? () => setCalendarOpen(true) : undefined}
        />
      ),
    },
    {
      id: 'just-played',
      label: t('radio.tabJustPlayed'),
      icon: <HistoryIcon size={14} />,
      count: recent.length > 0 ? recent.length : undefined,
      content: (
        <RadioJustPlayedPanel
          items={recent}
          error={sectionErrors.recent}
          onRetry={reload}
          handlers={{
            currentId,
            playerStatus,
            queueIds,
            onPlay: play,
            onTogglePause: () =>
              setPlayerStatus(
                playerStatus === 'playing' || playerStatus === 'loading'
                  ? 'paused'
                  : 'playing',
              ),
            onQueue: enqueue,
            onTrackInfo: (item, playable) =>
              setInfoTrack({
                title: item.title,
                artistName: item.artistName,
                artistUsername: item.artistUsername,
                artworkUrl: item.artworkUrl,
                meta: formatRadioAgo(item.playedAt),
                playable: playable ?? undefined,
              }),
          }}
        />
      ),
    },
    {
      id: 'featured',
      label: t('radio.tabFeatured'),
      icon: <MicIcon size={14} />,
      count: featured.length > 0 ? featured.length : undefined,
      content: (
        <RadioFeaturedPanel
          items={featured}
          error={sectionErrors.featured}
          onRetry={reload}
        />
      ),
    },
  ];

  return (
    <ViewShell
      title={t('radio.title')}
      data-testid="radio-view"
      classes={{ root: 'px-0 pt-0' }}
      actions={
        station ? (
          <div className="flex shrink-0 items-center gap-2">
            {online && memberLive ? (
              <OnAirBadge />
            ) : online ? (
              <Badge variant="pill" color="cyan">
                {t('listen.replayBadge')}
              </Badge>
            ) : (
              <span className="text-accent-red-strong font-mono text-xs font-semibold tracking-wide uppercase">
                {t('radio.offline')}
              </span>
            )}
            <Tooltip
              side="bottom"
              content={
                <span className="flex max-w-xs flex-col gap-1">
                  <span className="font-semibold">
                    {station.user.displayName} · @{TAHTI_RADIO_SLUG}
                  </span>
                  {description ? (
                    <span className="whitespace-pre-wrap">{description}</span>
                  ) : null}
                </span>
              }
            >
              <Button
                type="button"
                size="icon-sm"
                variant="text"
                aria-label={t('radio.about', {
                  name: station.user.displayName,
                })}
                data-testid="radio-about"
              >
                <CircleHelpIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <div
          role="status"
          aria-label={t('radio.tuning')}
          className="flex flex-col gap-8"
        >
          <HeroSkeleton />
          <CardsRowSkeleton cards={4} />
        </div>
      ) : !station && stationError ? (
        <PageError
          title={t('radio.loadErrorTitle')}
          description={stationError}
          onRetry={reload}
        />
      ) : !station ? (
        <PageEmpty
          icon="radio"
          title={t('radio.unavailableTitle')}
          description={t('radio.unavailableDescription')}
          action={
            <Button size="sm" variant="secondary" onClick={reload}>
              {t('actions.refresh')}
            </Button>
          }
        />
      ) : (
        <ContentReveal className="flex flex-col gap-6">
          {!memberLive && sectionErrors.relay ? (
            <PageErrorBanner
              title={t('radio.memberRelayError')}
              description={sectionErrors.relay}
              onRetry={reload}
            />
          ) : null}

          <RadioPlayerWidget
            station={station}
            logoUrl={stationLogo}
            artworkUrl={
              otherCurrent
                ? (otherCurrent.artworkUrl ?? null)
                : (overlayCurrent?.artworkUrl ?? null)
            }
            liveChannel={otherCurrent ? null : memberLive}
            online={online}
            offlineContent={
              <PageEmpty
                icon="radio"
                title={t('radio.offAirTitle')}
                description={t('radio.offAirDescription')}
                action={
                  <div className="flex flex-wrap gap-2">
                    <ButtonLink to="/" size="sm" variant="secondary">
                      {t('radio.browseListen')}
                    </ButtonLink>
                    <Button size="sm" variant="secondary" onClick={reload}>
                      {t('actions.refresh')}
                    </Button>
                  </div>
                }
              />
            }
            info={
              <RadioNowPlayingOverlay
                label={
                  otherCurrent
                    ? otherIsStation
                      ? t('radio.onOtherStation')
                      : t('radio.nowPlaying')
                    : memberLive
                      ? t('radio.liveNow')
                      : t('radio.nowPlaying')
                }
                current={otherCurrent ?? overlayCurrent}
                next={otherCurrent ? null : overlayNext}
                onCurrentInfo={
                  !otherCurrent && !memberLive && nowPlaying
                    ? () =>
                        setInfoTrack({
                          title: nowPlaying.title,
                          artistName: nowPlaying.artistName,
                          artistUsername: nowPlaying.artistUsername,
                          artworkUrl: nowPlaying.artworkUrl,
                          meta: t('radio.liveNow'),
                        })
                    : undefined
                }
              />
            }
            playControl={
              otherCurrent ? undefined : (
                <RadioPlayButton
                  playing={isRadioPlaying}
                  playLabel={t('radio.playRadio')}
                  pauseLabel={t('radio.pauseRadio')}
                  onToggle={playStation}
                />
              )
            }
            actions={
              <RadioStationActions
                favorited={favorited}
                favoriteLabel={t('actions.addToFavorites')}
                unfavoriteLabel={t('actions.removeFromFavorites')}
                onToggleFavorite={() =>
                  void toggleFavoriteChannel({
                    slug: TAHTI_RADIO_SLUG,
                    username: station.user.username,
                    displayName: station.user.displayName,
                    avatarUrl: station.user.avatarUrl,
                  })
                }
                channelSlug={TAHTI_RADIO_SLUG}
                openChannelLabel={t('actions.openChannel')}
                editPlaylistLabel={
                  canEditPlaylist ? t('radio.editPlaylist') : undefined
                }
                onBackToRadio={offRotation ? playStation : undefined}
                backToRadioLabel={t('radio.backToRadio')}
              />
            }
            notice={
              <StationUnavailableNotice
                playableId={radioPlayableId}
                streamUrl={station?.hlsUrl}
                onPlay={playStation}
                className="mx-4 my-3"
              />
            }
            selectedTabIndex={RADIO_TABS.indexOf(activeTab)}
            defaultExpanded={search.tab !== undefined}
            onTabChange={selectTab}
            tabs={RADIO_TABS.map((id) =>
              playerTabs.find((tab) => tab.id === id)!,
            )}
          />
        </ContentReveal>
      )}

      <section
        className="mt-6 flex flex-col gap-6"
        data-testid="radio-stations"
      >
        <FavoriteStationsRow />
        <RadioStationsRow
          presets={radioPresets.presets}
          setPresets={radioPresets.setPresets}
          onRetry={radioPresets.retry}
          ownStations={ownStations}
          signedIn={signedIn}
          title={t('radioBrowserDirectoryCardMore.stations')}
          wrap
          actions={
            <RadioStationRowActions onOwnStationsChange={setOwnStations} />
          }
          data-testid="radio-stations-row"
        />
      </section>

      <TrackInfoDialog
        isOpen={Boolean(infoTrack)}
        onClose={() => setInfoTrack(null)}
        track={infoTrack}
      />

      <RadioBookingCalendar
        isOpen={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        onBooked={reloadUpcoming}
      />
    </ViewShell>
  );
}
