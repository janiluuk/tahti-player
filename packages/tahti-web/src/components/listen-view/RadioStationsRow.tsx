import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { CardsRow } from '@tahti-player/ui';

import type { EnabledInternetRadioPreset } from '../../api/client';
import type { MyRadioStation } from '../../api/my-radio-stations';
import { fetchStationNowPlaying } from '../../api/radio-now-playing';
import { fetchRadioStation } from '../../api/radio-public';
import type { TahtiPlayable } from '../../api/types';
import {
  radioStation,
  radioStationPlayable,
} from '../../content/radioStations';
import { usePolling } from '../../hooks/usePolling';
import { useSavedStationArtwork } from '../../hooks/useSavedStationArtwork';
import { RADIO_STATIONS_FILTER_MIN_ITEMS } from '../../lib/radioStationsFilter';
import { useLibraryStore } from '../../stores/libraryStore';
import { useListenerWidgetsStore } from '../../stores/listenerWidgetsStore';
import { usePlayerStore } from '../../stores/playerStore';
import { PageError } from '../PageStates';
import { RemoveWidgetDialog } from '../RemoveWidgetDialog';
import { ListenSection } from './ListenSection';
import { RadioRowCard, type RadioRowItem } from './RadioRowCard';
import type { ListenSectionState } from './useListenSections';

const NOW_PLAYING_POLL_MS = 45_000;

function radioItemPlayable(
  item: RadioRowItem,
  nowPlaying?: string,
): TahtiPlayable | null {
  if (item.kind === 'tahti') {
    return item.playable;
  }
  if (item.kind === 'catalog') {
    const streamUrl = item.station.streamUrl;
    return streamUrl
      ? radioStationPlayable({ ...item.station, streamUrl })
      : null;
  }
  if (item.kind === 'saved') {
    const { station } = item;
    return {
      id: item.id,
      kind: 'radio',
      title: station.name,
      artist: station.country ?? station.name,
      coverUrl: station.favicon,
      streamUrl: station.streamUrl,
      protocol: 'https',
      sourceProvider: 'radio',
    };
  }
  const station =
    item.kind === 'preset'
      ? {
          name: item.preset.name,
          iconUrl: item.preset.iconUrl,
          streamUrl: item.preset.streamUrl,
        }
      : item.station;
  if (!station.streamUrl) {
    return null;
  }
  return {
    id: item.id,
    kind: 'radio',
    title: nowPlaying ?? station.name,
    artist: station.name,
    coverUrl: station.iconUrl ?? undefined,
    streamUrl: station.streamUrl,
    protocol: 'https',
    sourceProvider: 'internet-radio',
  };
}

export function RadioStationsRow({
  presets,
  onRetry,
  ownStations = [],
  signedIn,
  actions,
  title,
  wrap = false,
  'data-testid': testId = 'listen-radio',
}: {
  presets: ListenSectionState<EnabledInternetRadioPreset[]>;
  setPresets: Dispatch<SetStateAction<EnabledInternetRadioPreset[]>>;
  onRetry: () => void;
  ownStations?: MyRadioStation[];
  signedIn: boolean;
  actions?: ReactNode;
  /** Section heading; Listen's "Radio" when omitted. */
  title?: string;
  /** Wrapping grid instead of a carousel, for the Radio page. */
  wrap?: boolean;
  'data-testid'?: string;
}) {
  const playFromList = usePlayerStore((s) => s.playFromList);
  const currentId = usePlayerStore((s) => s.currentId);
  const playbackStatus = usePlayerStore((s) => s.status);
  const setPlaybackStatus = usePlayerStore((s) => s.setStatus);
  const favoriteTracks = useLibraryStore((s) => s.favoriteTracks);
  const toggleFavoriteStation = useLibraryStore((s) => s.toggleFavoriteStation);
  const enabledStationIds = useListenerWidgetsStore((s) => s.enabledStationIds);
  const stationOverrides = useListenerWidgetsStore((s) => s.stationOverrides);
  const toggleStation = useListenerWidgetsStore((s) => s.toggleStation);
  const savedStations = useListenerWidgetsStore((s) => s.savedBrowserStations);
  useSavedStationArtwork(savedStations);
  const removeSavedStation = useListenerWidgetsStore(
    (s) => s.removeSavedBrowserStation,
  );
  const [pendingRemoval, setPendingRemoval] = useState<{
    kind: 'catalog' | 'saved';
    id: string;
    label: string;
  } | null>(null);
  const [presetNowPlaying, setPresetNowPlaying] = useState<
    Record<string, string>
  >({});
  const { t } = useTranslation('web');
  const [tahtiRadio, setTahtiRadio] = useState<TahtiPlayable | null>(null);
  const [tahtiRadioShow, setTahtiRadioShow] = useState<string | null>(null);
  const [tahtiRadioSettled, setTahtiRadioSettled] = useState(false);
  const refreshInFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void fetchRadioStation()
      .then(({ data, playable }) => {
        if (!cancelled && playable?.streamUrl) {
          setTahtiRadio(playable);
          setTahtiRadioShow(data?.nowPlayingShow?.name ?? null);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setTahtiRadioSettled(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const radioPresets = presets.data;

  const refreshPresetNowPlaying = useCallback(async () => {
    if (radioPresets.length === 0 || refreshInFlight.current) {
      return;
    }
    refreshInFlight.current = true;
    try {
      const entries = await Promise.all(
        radioPresets.map(async (preset) => {
          const title = await fetchStationNowPlaying({
            programmingUrl: preset.programmingUrl,
            streamUrl: preset.streamUrl,
          });
          return [preset.id, title] as const;
        }),
      );
      const next: Record<string, string> = {};
      for (const [id, title] of entries) {
        if (title) {
          next[id] = title;
        }
      }
      setPresetNowPlaying(next);
    } catch {
      return;
    } finally {
      refreshInFlight.current = false;
    }
  }, [radioPresets]);

  useEffect(() => {
    void refreshPresetNowPlaying();
  }, [refreshPresetNowPlaying]);

  usePolling(
    () => void refreshPresetNowPlaying(),
    NOW_PLAYING_POLL_MS,
    radioPresets.length > 0,
  );

  // Catalog stations (packages/tahti-web/src/content/radioStations.ts) fill
  // in any station that doesn't already have a board-curated preset enabled
  // for it (matched by name) — the preset's admin-uploaded artwork wins when
  // both exist for the same station.
  const presetsSettled = presets.status !== 'loading';
  const rowSettled = presetsSettled && tahtiRadioSettled;
  const items = useMemo<RadioRowItem[]>(() => {
    const presetNames = new Set(radioPresets.map((preset) => preset.name));
    const catalog = (presetsSettled ? enabledStationIds : [])
      .map((id) => {
        const station = radioStation(id);
        return station ? { ...station, ...stationOverrides[id] } : undefined;
      })
      .filter((station) => station != null)
      .filter((station) => !presetNames.has(station.name));
    return [
      ...(tahtiRadio
        ? [
            {
              id: tahtiRadio.id,
              title: t('radio.stationName'),
              kind: 'tahti' as const,
              playable: tahtiRadio,
            },
          ]
        : []),
      ...radioPresets.map((preset) => ({
        id: `radio-preset:${preset.id}`,
        title: preset.name,
        kind: 'preset' as const,
        preset,
      })),
      ...catalog.map((station) => ({
        id: `radio-widget:${station.id}`,
        title: station.name,
        kind: 'catalog' as const,
        station,
      })),
      ...ownStations.map((station) => ({
        id: `radio:my-${station.id}`,
        title: station.name,
        kind: 'mine' as const,
        station,
      })),
      ...savedStations.map((station) => ({
        id: `radio:${station.id}`,
        title: station.name,
        kind: 'saved' as const,
        station,
      })),
    ];
  }, [
    tahtiRadio,
    t,
    radioPresets,
    presetsSettled,
    enabledStationIds,
    stationOverrides,
    ownStations,
    savedStations,
  ]);

  const nowPlayingFor = (item: RadioRowItem) =>
    item.kind === 'tahti'
      ? (tahtiRadioShow ?? undefined)
      : item.kind === 'preset'
        ? presetNowPlaying[item.preset.id]
        : undefined;

  const playables = useMemo(
    () =>
      items
        .map((item) =>
          radioItemPlayable(
            item,
            item.kind === 'preset'
              ? presetNowPlaying[item.preset.id]
              : undefined,
          ),
        )
        .filter((playable): playable is TahtiPlayable => playable != null),
    [items, presetNowPlaying],
  );

  const isActive = (id: string) =>
    currentId === id &&
    (playbackStatus === 'playing' || playbackStatus === 'loading');

  const togglePlay = (id: string) => {
    if (currentId === id) {
      setPlaybackStatus(isActive(id) ? 'paused' : 'playing');
      return;
    }
    const index = playables.findIndex((playable) => playable.id === id);
    if (index >= 0) {
      playFromList(playables, index);
    }
  };

  const favoriteIds = new Set(favoriteTracks.map((track) => track.id));
  const rowLabels = {
    filterPlaceholder: t('listen.filterStations'),
    nothingFound: t('listen.nothingFound'),
  };
  const heading = title ?? t('listen.radio');

  return (
    <>
      <ListenSection
        data-testid={testId}
        title={heading}
        status={
          !rowSettled
            ? 'loading'
            : items.length > (tahtiRadio ? 1 : 0)
              ? 'ready'
              : presets.status
        }
        staticSkeleton
        empty={items.length === 0}
        emptyTitle={t('listen.noRadioStations')}
        emptyDescription={
          signedIn ? t('listen.addStationsFromStore') : undefined
        }
        onRetry={onRetry}
        actions={actions}
        expectFilter={
          // While the curated presets load, count on at least one: the board
          // keeps some enabled, and production has never served none.
          1 +
            enabledStationIds.length +
            ownStations.length +
            savedStations.length +
            Math.max(radioPresets.length, 1) >=
          RADIO_STATIONS_FILTER_MIN_ITEMS
        }
      >
        <CardsRow
          actions={actions}
          defaultLayout="cards"
          data-testid={testId}
          title={heading}
          wrap={wrap}
          items={items}
          labels={rowLabels}
          filterMinItems={RADIO_STATIONS_FILTER_MIN_ITEMS}
          renderItem={(item) => {
            const favorite = radioItemPlayable(item);
            return (
              <RadioRowCard
                item={item}
                isPlaying={isActive(item.id)}
                nowPlaying={nowPlayingFor(item)}
                onPlay={() => togglePlay(item.id)}
                onRemove={
                  item.kind === 'catalog' || item.kind === 'saved'
                    ? () =>
                        setPendingRemoval({
                          kind: item.kind,
                          id: item.station.id,
                          label: item.station.name,
                        })
                    : undefined
                }
                favorited={favoriteIds.has(item.id)}
                onFavorite={
                  favorite ? () => toggleFavoriteStation(favorite) : undefined
                }
              />
            );
          }}
        />
        {presets.status === 'error' ? (
          <PageError
            title={t('listen.curatedStationsError')}
            onRetry={onRetry}
          />
        ) : null}
      </ListenSection>
      <RemoveWidgetDialog
        isOpen={pendingRemoval != null}
        label={pendingRemoval?.label ?? ''}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() => {
          if (pendingRemoval?.kind === 'catalog') {
            toggleStation(pendingRemoval.id);
          } else if (pendingRemoval) {
            removeSavedStation(pendingRemoval.id);
          }
          setPendingRemoval(null);
        }}
      />
    </>
  );
}
