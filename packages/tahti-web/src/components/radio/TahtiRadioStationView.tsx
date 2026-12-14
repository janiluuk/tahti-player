import { CalendarDaysIcon, HeartIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  backButtonCornerClassName,
  BackButtonLink,
  Badge,
  Button,
  ButtonLink,
  CardsRow,
  EditIconLink,
  MediaArtwork,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import { isAiDjTitle } from '../../api/ai-dj';
import {
  fetchRadio,
  fetchRadioRecentlyPlayed,
  fetchRadioStation,
  TAHTI_RADIO_SLUG,
} from '../../api/client';
import {
  fetchRadioShowUpcoming,
  type RadioShowUpcomingTrack,
} from '../../api/shows';
import type {
  PublicChannel,
  RadioNowPlaying,
  RadioRecentlyPlayedItem,
  TahtiPlayable,
} from '../../api/types';
import {
  RADIO_STATIONS,
  radioStationPlayable,
} from '../../content/radioStations';
import { usePolling } from '../../hooks/usePolling';
import { useRadioShows } from '../../hooks/useRadioShows';
import { hasAccountRole } from '../../lib/accountRoles';
import { RADIO_STATIONS_FILTER_MIN_ITEMS } from '../../lib/radioStationsFilter';
import { useAuthStore } from '../../stores/authStore';
import { useLibraryStore } from '../../stores/libraryStore';
import { useListenerWidgetsStore } from '../../stores/listenerWidgetsStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useRotationNowPlaying } from '../channel-view/useRotationNowPlaying';
import { RadioRowCard } from '../listen-view/RadioRowCard';
import { StationUnavailableNotice } from '../StationUnavailableNotice';
import { OnAirBadge } from '../tahti/OnAirBadge';
import { TrackInfoDialog, type TrackInfo } from '../TrackInfoDialog';
import { RadioComingUpShows } from './RadioComingUpShows';
import { formatRadioAgo } from './RadioJustPlayedPanel';
import { RadioStationDial } from './RadioStationDial';
import { RadioTrackTable } from './RadioTrackTable';
import { SongRequestButton } from './SongRequestButton';

const TAHTI_RADIO_LOGO = '/logo-black.png';

export function TahtiRadioStationView() {
  const { t } = useTranslation(['web', 'radio']);
  const [station, setStation] = useState<PublicChannel | null>(null);
  const [relay, setRelay] = useState<RadioNowPlaying | null>(null);
  const [recent, setRecent] = useState<RadioRecentlyPlayedItem[]>([]);
  const [rotation, setRotation] = useState<RadioShowUpcomingTrack[]>([]);
  const [infoTrack, setInfoTrack] = useState<TrackInfo | null>(null);

  const user = useAuthStore((s) => s.user);
  const canEditPlaylist = hasAccountRole(user, 'BOARD');
  const favorited = useLibraryStore((s) =>
    s.favoriteChannels.some((c) => c.slug === TAHTI_RADIO_SLUG),
  );
  const toggleFavoriteChannel = useLibraryStore((s) => s.toggleFavoriteChannel);
  const stationOverrides = useListenerWidgetsStore((s) => s.stationOverrides);

  const play = usePlayerStore((s) => s.play);
  const playFromList = usePlayerStore((s) => s.playFromList);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const currentId = usePlayerStore((s) => s.currentId);
  const status = usePlayerStore((s) => s.status);
  const setStatus = usePlayerStore((s) => s.setStatus);

  const loadStation = useCallback(() => {
    void fetchRadioStation().then(({ data }) => {
      if (data) {
        setStation(data);
      }
    });
    void fetchRadio().then(({ data }) => {
      if (data) {
        setRelay(data);
      }
    });
    void fetchRadioRecentlyPlayed().then(({ data }) => setRecent(data));
    void fetchRadioShowUpcoming(TAHTI_RADIO_SLUG).then(({ data }) =>
      setRotation(data),
    );
  }, []);

  useEffect(() => {
    loadStation();
  }, [loadStation]);

  usePolling(
    () => {
      void fetchRadio().then(({ data }) => {
        if (data) {
          setRelay(data);
        }
      });
      void fetchRadioRecentlyPlayed().then(({ data }) => setRecent(data));
    },
    30_000,
    true,
  );

  const online = Boolean(station?.state === 'LIVE' && station?.hlsUrl);
  const { nowPlaying, next: nextTrack } = useRotationNowPlaying(
    TAHTI_RADIO_SLUG,
    station?.nowPlaying ?? null,
    station?.nowPlayingNext,
  );
  const memberLive =
    relay?.live && relay.channel
      ? {
          slug: relay.channel.slug,
          name: relay.channel.displayName ?? relay.channel.slug,
          title: relay.channel.title,
        }
      : null;

  const radioPlayableId = `radio:${TAHTI_RADIO_SLUG}`;
  const isCurrent = currentId === radioPlayableId;
  const isPlaying = isCurrent && (status === 'playing' || status === 'loading');

  const togglePlay = () => {
    if (isCurrent) {
      setStatus(isPlaying ? 'paused' : 'playing');
      return;
    }
    void fetchRadioStation().then(({ playable }) => {
      if (playable) {
        play(playable);
      }
    });
  };

  const stationName = station?.user.displayName ?? t('radio.title');
  const stationLogo = station?.user.avatarUrl ?? TAHTI_RADIO_LOGO;
  const onAirText = memberLive
    ? memberLive.title
      ? `${memberLive.name} — ${memberLive.title}`
      : memberLive.name
    : nowPlaying
      ? isAiDjTitle(nowPlaying.title)
        ? `${nowPlaying.title} — ${t('aiDj.nowPlayingLabel')}`
        : `${nowPlaying.artistName} — ${nowPlaying.title}`
      : null;
  const radioShows = useRadioShows();
  const onAirShow = !memberLive ? (station?.nowPlayingShow ?? null) : null;
  const nextItem = !memberLive ? (nextTrack ?? rotation[0] ?? null) : null;

  const rotationHead = rotation[0];
  const upNextRotation =
    nowPlaying &&
    rotationHead &&
    rotationHead.title === nowPlaying.title &&
    rotationHead.artistName === nowPlaying.artistName
      ? rotation.slice(1)
      : rotation;

  const others = RADIO_STATIONS.map((item) => ({
    ...item,
    ...stationOverrides[item.id],
  }));

  const favoriteLabel = favorited
    ? t('actions.removeFromFavorites')
    : t('actions.addToFavorites');

  const playableForRecent = (
    item: RadioRecentlyPlayedItem,
  ): TahtiPlayable | null => {
    if (!item.soundId || !item.audioUrl) {
      return null;
    }
    return {
      id: `sound:${item.soundId}`,
      kind: 'sound',
      title: item.title,
      artist: item.artistName,
      channelSlug: item.artistUsername ?? undefined,
      coverUrl: item.artworkUrl ?? undefined,
      streamUrl: item.audioUrl,
      protocol: 'https',
    };
  };

  return (
    <ViewShell
      title={stationName}
      subtitle={t('radio.tagline')}
      data-testid="radio-station-page"
      classes={{ content: 'gap-6' }}
      corner={
        <Tooltip
          content={t('radioStation.backToRadio')}
          side="right"
          wrapperClassName={backButtonCornerClassName}
        >
          <BackButtonLink
            to="/radio"
            aria-label={t('radioStation.backToRadio')}
          />
        </Tooltip>
      }
    >
      <RadioStationDial
        current={{ kind: 'station', id: TAHTI_RADIO_SLUG }}
        label={stationName}
        buttonsClassName="top-0 right-0"
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:pr-20">
          <div className="group relative shrink-0" data-testid="station-cover">
            <MediaArtwork
              src={stationLogo}
              alt={t('radio:radioStationViewBatch33.logoAlt', {
                name: stationName,
              })}
              size="lg"
              onPlay={togglePlay}
              isPlaying={isPlaying}
              playLabel={t('actions.playItem', { title: stationName })}
              pauseLabel={t('actions.pauseItem', { title: stationName })}
              playDisabled={station !== null && !online}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {online && memberLive ? (
                <OnAirBadge />
              ) : online ? (
                <Badge variant="pill" color="cyan">
                  {t('listen.replayBadge')}
                </Badge>
              ) : station ? (
                <Badge variant="pill" color="red">
                  {t('radio.offline')}
                </Badge>
              ) : null}
              <Badge variant="pill" color="blue">
                HLS · 24/7
              </Badge>
              {isPlaying ? (
                <Badge variant="pill" color="red">
                  {t('radioStation.playing')}
                </Badge>
              ) : null}
            </div>
            <div role="status" aria-live="polite" className="space-y-1 text-sm">
              {onAirText ? (
                <p>
                  <span className="text-foreground-secondary">
                    {t('radioStation.onAir')}{' '}
                  </span>
                  <span className="font-semibold">{onAirText}</span>
                </p>
              ) : (
                <p className="text-foreground-secondary">
                  {t('radioStation.noNowPlaying')}
                </p>
              )}
              {onAirShow ? (
                <p data-testid="station-on-air-show">
                  <span className="text-foreground-secondary">
                    {t('radioShows.show')}{' '}
                  </span>
                  <span className="font-semibold">{onAirShow.name}</span>
                </p>
              ) : null}
              {nextItem ? (
                <p className="text-foreground-secondary text-xs">
                  <span className="font-semibold">{t('radio.nextLine')} </span>
                  {`${nextItem.artistName} — ${nextItem.title}`}
                </p>
              ) : null}
            </div>
            <StationUnavailableNotice
              playableId={radioPlayableId}
              streamUrl={station?.hlsUrl}
              onPlay={togglePlay}
            />
            <div
              role="group"
              aria-label={t('radioStation.controlsAria')}
              className="flex flex-wrap items-center gap-2"
            >
              <Tooltip content={favoriteLabel} side="top">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  aria-label={favoriteLabel}
                  aria-pressed={favorited}
                  data-testid="radio-favorite-button"
                  onClick={() =>
                    void toggleFavoriteChannel({
                      slug: TAHTI_RADIO_SLUG,
                      username: station?.user.username ?? TAHTI_RADIO_SLUG,
                      displayName: stationName,
                      avatarUrl: station?.user.avatarUrl ?? null,
                    })
                  }
                >
                  <HeartIcon
                    size={16}
                    aria-hidden
                    className={
                      favorited ? 'fill-accent-red text-accent-red' : undefined
                    }
                  />
                </Button>
              </Tooltip>
              <SongRequestButton slug={TAHTI_RADIO_SLUG} />
              <Tooltip content={t('radioStation.programmeGuide')} side="top">
                <ButtonLink
                  to="/radio"
                  size="icon-sm"
                  variant="secondary"
                  aria-label={t(
                    'radio:radioStationViewBatch33.programmeGuide',
                    {
                      name: stationName,
                    },
                  )}
                  data-testid="station-schedule"
                >
                  <CalendarDaysIcon size={16} aria-hidden />
                </ButtonLink>
              </Tooltip>
              {canEditPlaylist ? (
                <EditIconLink
                  label={t('radio.editPlaylist')}
                  to="/admin/radio"
                  search={{ tab: 'playlist' }}
                  variant="secondary"
                  data-testid="radio-edit-playlist"
                />
              ) : null}
            </div>
          </div>
        </div>
      </RadioStationDial>

      <RadioComingUpShows airings={radioShows?.upcoming ?? []} />

      {!memberLive && upNextRotation.length > 0 ? (
        <section className="flex flex-col gap-3" data-testid="station-up-next">
          <h2 className="text-base font-bold">{t('radio.tabUpNext')}</h2>
          <RadioTrackTable rows={upNextRotation} />
        </section>
      ) : null}

      {recent.length > 0 ? (
        <section
          className="flex flex-col gap-3"
          data-testid="station-just-played"
        >
          <h2 className="text-base font-bold">{t('radio.tabJustPlayed')}</h2>
          <RadioTrackTable
            rows={(() => {
              const entries = recent.map((item) => ({
                item,
                playable: playableForRecent(item),
              }));
              const playableList = entries
                .map((entry) => entry.playable)
                .filter((entry): entry is TahtiPlayable => entry !== null);
              return entries.map(({ item, playable }) => {
                const rowCurrent =
                  playable !== null && currentId === playable.id;
                const rowPlaying =
                  rowCurrent && (status === 'playing' || status === 'loading');
                const playIndex = playable
                  ? playableList.indexOf(playable)
                  : -1;
                return {
                  id: item.id,
                  title: item.title,
                  artistName: item.artistName,
                  artworkUrl: item.artworkUrl,
                  artworkSeed: item.soundId ?? item.id,
                  current: rowCurrent,
                  playing: rowPlaying,
                  annotation: formatRadioAgo(item.playedAt),
                  onPlay: playable
                    ? () => {
                        if (rowCurrent) {
                          setStatus(rowPlaying ? 'paused' : 'playing');
                        } else if (playIndex >= 0) {
                          playFromList(playableList, playIndex);
                        } else {
                          play(playable);
                        }
                      }
                    : undefined,
                  onQueue: playable ? () => enqueue(playable) : undefined,
                  onInfo: () =>
                    setInfoTrack({
                      title: item.title,
                      artistName: item.artistName,
                      artistUsername: item.artistUsername,
                      artworkUrl: item.artworkUrl,
                      meta: formatRadioAgo(item.playedAt),
                      playable,
                    }),
                };
              });
            })()}
          />
        </section>
      ) : null}

      <CardsRow
        title={t('radioStation.otherStations')}
        data-testid="other-stations"
        items={others.map((item) => ({
          id: `radio-widget:${item.id}`,
          title: item.name,
          kind: 'catalog' as const,
          station: item,
        }))}
        labels={{
          filterPlaceholder: t('listen.filterStations'),
          nothingFound: t('radio:radioStationViewBatch33.noStationsMatch'),
        }}
        filterMinItems={RADIO_STATIONS_FILTER_MIN_ITEMS}
        renderItem={(item) => {
          const itemPlaying =
            currentId === item.id &&
            (status === 'playing' || status === 'loading');
          return (
            <RadioRowCard
              item={item}
              isPlaying={itemPlaying}
              onPlay={() => {
                if (currentId === item.id) {
                  setStatus(itemPlaying ? 'paused' : 'playing');
                } else if (item.station.streamUrl) {
                  play(
                    radioStationPlayable({
                      ...item.station,
                      streamUrl: item.station.streamUrl,
                    }),
                  );
                }
              }}
            />
          );
        }}
      />

      <TrackInfoDialog
        isOpen={Boolean(infoTrack)}
        onClose={() => setInfoTrack(null)}
        track={infoTrack}
      />
    </ViewShell>
  );
}
