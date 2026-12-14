import { Link } from '@tanstack/react-router';
import {
  CalendarDaysIcon,
  GlobeIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  backButtonCornerClassName,
  BackButtonLink,
  Badge,
  Button,
  ButtonAnchor,
  CardsRow,
  MediaArtwork,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import { TAHTI_RADIO_SLUG } from '../api/playables';
import type { StationPlay } from '../api/radio-shows';
import { RadioRowCard } from '../components/listen-view/RadioRowCard';
import { PageEmpty } from '../components/PageStates';
import { RadioComingUpShows } from '../components/radio/RadioComingUpShows';
import { formatRadioAgo } from '../components/radio/RadioJustPlayedPanel';
import { RadioStationDial } from '../components/radio/RadioStationDial';
import { RadioTrackTable } from '../components/radio/RadioTrackTable';
import { TahtiRadioStationView } from '../components/radio/TahtiRadioStationView';
import { RadioStationCoverEditButton } from '../components/RadioStationCover';
import { RemoveWidgetDialog } from '../components/RemoveWidgetDialog';
import { StationUnavailableNotice } from '../components/StationUnavailableNotice';
import {
  RADIO_STATIONS,
  radioStation,
  radioStationPlayable,
  stationNowPlayingSource,
} from '../content/radioStations';
import { useInternetRadioSession } from '../hooks/useInternetRadioSession';
import { useStationComingUp } from '../hooks/useStationComingUp';
import { useStationHistory } from '../hooks/useStationHistory';
import { useStationNowPlaying } from '../hooks/useStationNowPlaying';
import { RADIO_STATIONS_FILTER_MIN_ITEMS } from '../lib/radioStationsFilter';
import { useListenerWidgetsStore } from '../stores/listenerWidgetsStore';
import { usePlayerStore } from '../stores/playerStore';

/** The programme page reports "Artist — Song" in `artist` and the
 * programme in `title`; a page without track info only has the programme. */
export function splitStationPlay(play: StationPlay): {
  title: string;
  artistName: string;
} {
  const track = play.artist?.trim();
  if (!track) {
    return { title: play.title ?? '', artistName: '' };
  }
  const [artist, ...song] = track.split(' — ');
  return song.length > 0
    ? { title: song.join(' — '), artistName: artist ?? '' }
    : { title: track, artistName: '' };
}

/** In-app page for one of the curated external stations in
 * `content/radioStations.ts`, instead of sending listeners off to the
 * broadcaster's site. */
export function RadioStationView({ stationId }: { stationId: string }) {
  if (stationId === TAHTI_RADIO_SLUG) {
    return <TahtiRadioStationView />;
  }
  return <CatalogRadioStationView stationId={stationId} />;
}

function CatalogRadioStationView({ stationId }: { stationId: string }) {
  const { t } = useTranslation(['web', 'radio']);
  const base = radioStation(stationId);
  const stationOverrides = useListenerWidgetsStore((s) => s.stationOverrides);
  const override = stationOverrides[stationId];
  const onListen = useListenerWidgetsStore((s) =>
    s.enabledStationIds.includes(stationId),
  );
  const toggleStation = useListenerWidgetsStore((s) => s.toggleStation);
  const play = usePlayerStore((s) => s.play);
  const currentId = usePlayerStore((s) => s.currentId);
  const status = usePlayerStore((s) => s.status);
  const setStatus = usePlayerStore((s) => s.setStatus);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const station = base ? { ...base, ...override } : undefined;
  const streamUrl = station?.streamUrl ?? null;
  const nowPlayingSource = station ? stationNowPlayingSource(station) : null;
  const nowPlaying = useStationNowPlaying(
    nowPlayingSource?.programmingUrl,
    nowPlayingSource?.streamUrl,
  );
  const serverHistory = useStationHistory(nowPlayingSource?.programmingUrl);
  const comingUp = useStationComingUp(nowPlayingSource?.programmingUrl);

  if (!station) {
    return (
      <PageEmpty
        headingLevel={1}
        icon="radio"
        title={t('radioStation.notFoundTitle')}
        description={t('radioStation.notFoundDescription')}
        action={
          <Link to="/radio" className="text-sm underline">
            {t('radioStation.backToRadio')}
          </Link>
        }
      />
    );
  }

  const playable = streamUrl
    ? radioStationPlayable({ ...station, streamUrl })
    : null;
  const current = playable !== null && currentId === playable.id;
  const playing = current && (status === 'playing' || status === 'loading');
  const session = useInternetRadioSession(playable, playing);
  const togglePlay = () => {
    if (!playable) {
      return;
    }
    if (current) {
      setStatus(playing ? 'paused' : 'playing');
      return;
    }
    play(playable);
  };
  const historyRows =
    serverHistory.length > 0
      ? serverHistory.map((item, index) => ({
          id: `${station.id}:${item.playedAt}:${index}`,
          ...splitStationPlay(item),
          artworkUrl: null,
          artworkSeed: station.id,
          annotation: formatRadioAgo(item.playedAt),
        }))
      : (session?.history ?? []).map((item) => ({
          id: item.id,
          title: item.title,
          artistName: item.artistName,
          artworkUrl: item.artworkUrl,
          annotation: formatRadioAgo(item.playedAt),
        }));
  const others = RADIO_STATIONS.filter((item) => item.id !== station.id).map(
    (item) => ({ ...item, ...stationOverrides[item.id] }),
  );
  const listenLabel = onListen
    ? t('radioStation.removeFromListen')
    : t('radioStation.addToListen');

  return (
    <ViewShell
      title={station.name}
      subtitle={`${station.genre} · ${station.language}`}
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
        current={{ kind: 'station', id: station.id }}
        label={station.name}
        buttonsClassName="top-0 right-0"
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:pr-20">
          <div className="group relative shrink-0" data-testid="station-cover">
            <MediaArtwork
              src={station.logoUrl}
              alt={t('radio:radioStationViewBatch33.logoAlt', {
                name: station.name,
              })}
              size="lg"
              onPlay={playable ? togglePlay : undefined}
              isPlaying={playing}
              playLabel={t('actions.playItem', { title: station.name })}
              pauseLabel={t('actions.pauseItem', { title: station.name })}
              playDisabled={!playable}
            />
            <div className="absolute top-2 right-2 z-[2]">
              <RadioStationCoverEditButton
                label={station.name}
                stationName={base?.name ?? station.name}
                catalogStationId={station.id}
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="pill" color="blue">
                {station.codec} · {station.bitrateKbps} kbps
              </Badge>
              {playing ? (
                <Badge variant="pill" color="red">
                  {t('radioStation.playing')}
                </Badge>
              ) : null}
            </div>
            <div role="status" aria-live="polite" className="space-y-1 text-sm">
              {nowPlaying ? (
                <p>
                  <span className="text-foreground-secondary">
                    {t('radioStation.onAir')}{' '}
                  </span>
                  <span className="font-semibold">{nowPlaying}</span>
                </p>
              ) : (
                <p className="text-foreground-secondary">
                  {streamUrl
                    ? t('radioStation.noNowPlaying')
                    : t('radioStation.noStream')}
                </p>
              )}
              {session?.program && session.program !== nowPlaying ? (
                <p className="text-foreground-secondary text-xs">
                  {session.program}
                </p>
              ) : null}
            </div>
            {playable ? (
              <StationUnavailableNotice
                playableId={playable.id}
                streamUrl={playable.streamUrl}
                onPlay={() => play(playable)}
              />
            ) : null}
            <div
              role="group"
              aria-label={t('radioStation.controlsAria')}
              className="flex flex-wrap items-center gap-2"
            >
              <Tooltip content={listenLabel} side="top">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  aria-label={listenLabel}
                  aria-pressed={onListen}
                  data-testid="station-listen-toggle"
                  onClick={() => {
                    if (onListen) {
                      setConfirmRemove(true);
                      return;
                    }
                    toggleStation(station.id);
                  }}
                >
                  {onListen ? (
                    <Trash2Icon
                      size={16}
                      aria-hidden
                      className="text-accent-red-strong"
                    />
                  ) : (
                    <PlusIcon size={16} aria-hidden />
                  )}
                </Button>
              </Tooltip>
              {station.detailUrl ? (
                <Tooltip content={t('radioStation.stationWebsite')} side="top">
                  <ButtonAnchor
                    href={station.detailUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    size="icon-sm"
                    variant="secondary"
                    aria-label={t('radio:radioStationViewBatch33.website', {
                      name: station.name,
                    })}
                    data-testid="station-website"
                  >
                    <GlobeIcon size={16} aria-hidden />
                  </ButtonAnchor>
                </Tooltip>
              ) : null}
              {station.programmingUrl &&
              station.programmingUrl !== station.detailUrl ? (
                <Tooltip content={t('radioStation.programmeGuide')} side="top">
                  <ButtonAnchor
                    href={station.programmingUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    size="icon-sm"
                    variant="secondary"
                    aria-label={t(
                      'radio:radioStationViewBatch33.programmeGuide',
                      {
                        name: station.name,
                      },
                    )}
                  >
                    <CalendarDaysIcon size={16} aria-hidden />
                  </ButtonAnchor>
                </Tooltip>
              ) : null}
            </div>
          </div>
        </div>
      </RadioStationDial>
      <RadioComingUpShows
        airings={comingUp.map((programme) => ({
          showId: `${programme.title}:${programme.startsAt}`,
          name: programme.title,
          description: null,
          coverUrl: null,
          startsAt: programme.startsAt,
          endsAt: programme.endsAt,
        }))}
      />
      {historyRows.length > 0 ? (
        <section
          className="flex flex-col gap-3"
          data-testid="station-just-played"
        >
          <h2 className="text-base font-bold">{t('radio.tabJustPlayed')}</h2>
          <RadioTrackTable rows={historyRows} />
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
          const isPlaying =
            currentId === item.id &&
            (status === 'playing' || status === 'loading');
          return (
            <RadioRowCard
              item={item}
              isPlaying={isPlaying}
              onPlay={() => {
                if (currentId === item.id) {
                  setStatus(isPlaying ? 'paused' : 'playing');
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
      <RemoveWidgetDialog
        isOpen={confirmRemove}
        label={station.name}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => {
          toggleStation(station.id);
          setConfirmRemove(false);
        }}
      />
    </ViewShell>
  );
}
