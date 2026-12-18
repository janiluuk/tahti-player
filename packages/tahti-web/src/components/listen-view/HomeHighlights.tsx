import { Link, useNavigate } from '@tanstack/react-router';
import { ListPlusIcon, PlayIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  Card,
  CardsRow,
  Tooltip,
  useShiftHeld,
} from '@tahti-player/ui';

import { fetchSmartLink, type FetchMeta } from '../../api/client';
import { fetchTahtiSelects, fetchTopTracks } from '../../api/discover';
import {
  fetchLatestReleases,
  type LatestRelease,
} from '../../api/latest-releases';
import { isForceMock } from '../../api/mode';
import type { DiscoverTrackItem, TahtiPlayable } from '../../api/types';
import { useDiscoverTrackPlayback } from '../../hooks/useDiscoverTrackPlayback';
import { capItemsPerArtist } from '../../lib/artistCap';
import { placeholderArtworkUrl } from '../../lib/placeholderArt';
import { useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { webT } from '../../lib/webT';
import { usePlayerStore } from '../../stores/playerStore';
import { smartLinkPlayables } from '../../views/smart-link/smartLinkTracks';
import { ListenSection } from './ListenSection';
import type { ListenSectionStatus } from './useListenSections';

function useRowLabels() {
  const { t } = useTranslation(['web', 'listen']);
  return {
    filterPlaceholder: t('listen.filterPlaceholder'),
    nothingFound: t('listen.nothingFound'),
  };
}

type Section<T> = { data: T[]; status: ListenSectionStatus };

const NO_ITEMS: never[] = [];

/** One row's items, kept as a snapshot under `key`: a revisit renders the
 * last result at once and refreshes in the background; a failed refresh
 * keeps the saved items. */
function useSection<T>(
  key: string,
  load: () => Promise<{ data: T[]; meta: FetchMeta }>,
): Section<T> & { retry: () => void } {
  const { data, error, retry } = useSnapshotFetch<T[]>(key, async () => {
    const { data: items, meta } = await load();
    if (meta.reason && !isForceMock()) {
      throw new Error(meta.reason);
    }
    return items;
  });
  const status: ListenSectionStatus = data
    ? 'ready'
    : error
      ? 'error'
      : 'loading';
  return { data: data ?? NO_ITEMS, status, retry };
}

type TrackRowItem = {
  id: string;
  title: string;
  track: DiscoverTrackItem;
  rank?: number;
};

function TrackCard({
  track,
  rank,
  row,
}: {
  track: DiscoverTrackItem;
  rank?: number;
  row?: DiscoverTrackItem[];
}) {
  const { t } = useTranslation(['web', 'listen']);
  const navigate = useNavigate();
  const { isPlaying, loading, togglePlay, queue } = useDiscoverTrackPlayback(
    track,
    row ? { row } : undefined,
  );
  const soundId = track.id.replace(/^sound:/, '');
  return (
    <Card
      surface="neutral"
      src={track.coverUrl ?? placeholderArtworkUrl(soundId)}
      artworkOverlay={
        rank ? (
          <Badge
            variant="pill"
            color="inverted"
            data-testid="track-rank"
            className="tabular-nums"
          >
            <span className="sr-only">{t('listen.rank', { rank })}</span>
            <span aria-hidden>{rank}</span>
          </Badge>
        ) : undefined
      }
      title={
        <Link to="/t/$id" params={{ id: soundId }} className="hover:underline">
          {track.title}
        </Link>
      }
      subtitle={
        <Link
          to="/channel/$slug"
          params={{ slug: track.channelSlug }}
          className="hover:underline"
        >
          {track.artist}
        </Link>
      }
      isPlaying={isPlaying}
      playDisabled={loading}
      playLabel={webT()('a11yNamed.play', { name: track.title })}
      pauseLabel={webT()('a11yNamed.pause', { name: track.title })}
      onPlay={() => void togglePlay()}
      onQueue={() => void queue()}
      queueLabel={webT()('a11yNamed.addToQueue', { name: track.title })}
      onClick={() => void navigate({ to: '/t/$id', params: { id: soundId } })}
    />
  );
}

const renderTrack = ({ track, rank }: TrackRowItem) => (
  <TrackCard track={track} rank={rank} />
);

const renderSelectsTrack =
  (row: DiscoverTrackItem[]) =>
  ({ track, rank }: TrackRowItem) => (
    <TrackCard track={track} rank={rank} row={row} />
  );

const loadSelects = () => fetchTahtiSelects();
const loadTrending = () =>
  fetchTopTracks('week', 'desc', { genres: [], contentTypes: [] });
const loadReleases = () => fetchLatestReleases(12);

/** Curated Tahti Selects picks, with their artwork. */
export function TahtiSelectsRow() {
  const { t } = useTranslation(['web', 'listen']);
  const rowLabels = useRowLabels();
  const selects = useSection('listen:selects', loadSelects);
  const capped = capItemsPerArtist(
    selects.data,
    (track) => track.artistUsername ?? track.channelSlug ?? track.artist,
  );
  const items: TrackRowItem[] = capped.map((track) => ({
    id: track.id,
    title: track.title,
    track,
  }));
  return (
    <ListenSection
      data-testid="listen-tahti-selects"
      title={t('listen.tahtiSelects')}
      status={selects.status}
      empty={items.length === 0}
      emptyTitle={t('listen.noSelectsPicks')}
      onRetry={selects.retry}
    >
      <CardsRow
        defaultLayout="cards"
        data-testid="listen-tahti-selects"
        title={t('listen.tahtiSelects')}
        filterable={false}
        items={items}
        labels={rowLabels}
        renderItem={renderSelectsTrack(selects.data)}
      />
    </ListenSection>
  );
}

const TRENDING_INITIAL = 12;

/** The most played tracks of the past week, ranked. */
export function TrendingRow() {
  const { t } = useTranslation(['web', 'listen']);
  const rowLabels = useRowLabels();
  const trending = useSection('listen:trending', loadTrending);
  const [expanded, setExpanded] = useState(false);
  const limited = !expanded && trending.data.length > TRENDING_INITIAL;
  const visible = capItemsPerArtist(
    trending.data,
    (track) => track.artistUsername ?? track.channelSlug ?? track.artist,
    { limit: limited ? TRENDING_INITIAL : trending.data.length },
  );
  const items: TrackRowItem[] = visible.map((track, index) => ({
    id: track.id,
    title: track.title,
    track,
    rank: index + 1,
  }));
  return (
    <ListenSection
      data-testid="listen-trending"
      title={t('listen.trendingThisWeek')}
      status={trending.status}
      empty={items.length === 0}
      emptyTitle={t('listen.nothingPlayedWeek')}
      onRetry={trending.retry}
    >
      <CardsRow
        defaultLayout="cards"
        data-testid="listen-trending"
        title={t('listen.trendingThisWeek')}
        filterable={false}
        items={items}
        labels={rowLabels}
        renderItem={renderTrack}
      />
      {limited ? (
        <Button
          variant="text"
          size="sm"
          className="self-start"
          onClick={() => setExpanded(true)}
        >
          {t('library.showMoreTracks', {
            count: trending.data.length - TRENDING_INITIAL,
          })}
        </Button>
      ) : null}
    </ListenSection>
  );
}

function releaseTypeLabel(type: string): string {
  if (type.length <= 2) {
    return type.toUpperCase();
  }
  return type.charAt(0) + type.slice(1).toLowerCase().replace(/_/g, ' ');
}

type ReleaseRowItem = { id: string; title: string; release: LatestRelease };

const releaseTracks = new Map<string, Promise<TahtiPlayable[]>>();

/** A release's playable tracks, fetched once per page visit. */
function loadReleaseTracks(slug: string): Promise<TahtiPlayable[]> {
  let tracks = releaseTracks.get(slug);
  if (!tracks) {
    tracks = fetchSmartLink(slug).then((res) => smartLinkPlayables(res.data));
    tracks.catch(() => releaseTracks.delete(slug));
    releaseTracks.set(slug, tracks);
  }
  return tracks;
}

function ReleaseCard({ release }: { release: LatestRelease }) {
  const { t } = useTranslation(['web', 'listen']);
  const navigate = useNavigate();
  const type = releaseTypeLabel(release.type);
  const [playables, setPlayables] = useState<TahtiPlayable[]>([]);
  const [loading, setLoading] = useState(false);
  const currentId = usePlayerStore((state) => state.currentId);
  const status = usePlayerStore((state) => state.status);
  const setStatus = usePlayerStore((state) => state.setStatus);
  const playFromList = usePlayerStore((state) => state.playFromList);
  const enqueueMany = usePlayerStore((state) => state.enqueueMany);
  const current = playables.some((track) => track.id === currentId);
  const isPlaying = current && (status === 'playing' || status === 'loading');
  const togglePlay = async () => {
    if (loading) {
      return;
    }
    if (current) {
      setStatus(isPlaying ? 'paused' : 'playing');
      return;
    }
    setLoading(true);
    try {
      const tracks =
        playables.length > 0
          ? playables
          : await loadReleaseTracks(release.smartLinkSlug);
      setPlayables(tracks);
      if (tracks.length === 0) {
        toast.info(t('toasts.releaseNoPlayableTracks'));
        return;
      }
      playFromList(tracks, 0);
    } catch {
      toast.error(t('toasts.releaseLoadFailed'));
    } finally {
      setLoading(false);
    }
  };
  const queue = async () => {
    try {
      const tracks = await loadReleaseTracks(release.smartLinkSlug);
      setPlayables(tracks);
      if (tracks.length === 0) {
        toast.info(t('toasts.releaseNoPlayableTracks'));
        return;
      }
      enqueueMany(tracks);
    } catch {
      toast.error(t('toasts.releaseLoadFailed'));
    }
  };
  return (
    <Card
      surface="neutral"
      src={release.artworkUrl ?? placeholderArtworkUrl(release.id)}
      thumbSrc={release.artworkThumbUrl}
      artworkOverlay={
        <Badge variant="pill" color="secondary">
          {type}
        </Badge>
      }
      onPlay={() => void togglePlay()}
      onQueue={() => void queue()}
      queueLabel={webT()('a11yNamed.addToQueue', { name: release.title })}
      playLabel={webT()('a11yNamed.play', { name: release.title })}
      pauseLabel={webT()('a11yNamed.pause', { name: release.title })}
      playDisabled={loading}
      isPlaying={isPlaying}
      title={
        <Link
          to="/r/$slug"
          params={{ slug: release.smartLinkSlug }}
          className="hover:underline"
        >
          {release.title}
        </Link>
      }
      subtitle={
        release.artistUsername ? (
          <Link
            to="/u/$username"
            params={{ username: release.artistUsername }}
            className="hover:underline"
          >
            {release.artistDisplayName}
          </Link>
        ) : (
          release.artistDisplayName
        )
      }
      onClick={() =>
        void navigate({
          to: '/r/$slug',
          params: { slug: release.smartLinkSlug },
        })
      }
    />
  );
}

/** Plays every track of the listed releases, newest release first; with
 * Shift held it adds them all to the queue instead. */
function PlayAllReleasesButton({ releases }: { releases: LatestRelease[] }) {
  const { t } = useTranslation(['web', 'listen']);
  const shiftHeld = useShiftHeld();
  const playFromList = usePlayerStore((state) => state.playFromList);
  const enqueueMany = usePlayerStore((state) => state.enqueueMany);
  const [busy, setBusy] = useState(false);
  const run = async (queueOnly: boolean) => {
    setBusy(true);
    try {
      const lists = await Promise.all(
        releases.map((release) =>
          loadReleaseTracks(release.smartLinkSlug).catch(
            () => [] as TahtiPlayable[],
          ),
        ),
      );
      const tracks = lists.flat();
      if (tracks.length === 0) {
        toast.info(t('toasts.releaseNoPlayableTracks'));
        return;
      }
      if (queueOnly) {
        enqueueMany(tracks);
      } else {
        playFromList(tracks, 0);
      }
    } finally {
      setBusy(false);
    }
  };
  const label = shiftHeld
    ? t('listen.queueAllNewReleases')
    : t('listen.playAllNewReleases');
  return (
    <Tooltip content={shiftHeld ? label : t('listen.playAllNewReleasesHint')}>
      <Button
        type="button"
        size="icon-sm"
        variant="secondary"
        aria-label={label}
        data-testid="listen-new-releases-play-all"
        disabled={busy || releases.length === 0}
        onClick={(event) => void run(event.shiftKey)}
      >
        {shiftHeld ? (
          <ListPlusIcon size={16} aria-hidden />
        ) : (
          <PlayIcon size={16} aria-hidden className="fill-current" />
        )}
      </Button>
    </Tooltip>
  );
}

/** Newest published releases from Tahti artists. */
export function NewReleasesRow() {
  const { t } = useTranslation(['web', 'listen']);
  const rowLabels = useRowLabels();
  const releases = useSection('listen:new-releases', loadReleases);
  const items: ReleaseRowItem[] = releases.data
    .filter((release) => Boolean(release.smartLinkSlug))
    .map((release) => ({ id: release.id, title: release.title, release }));
  return (
    <ListenSection
      data-testid="listen-new-releases"
      title={t('listen.newReleases')}
      status={releases.status}
      empty={items.length === 0}
      emptyTitle={t('listen.noReleasesYet')}
      onRetry={releases.retry}
    >
      <CardsRow
        defaultLayout="cards"
        data-testid="listen-new-releases"
        title={t('listen.newReleases')}
        filterable={false}
        actions={
          <PlayAllReleasesButton releases={items.map((item) => item.release)} />
        }
        items={items}
        labels={rowLabels}
        renderItem={({ release }: ReleaseRowItem) => (
          <ReleaseCard release={release} />
        )}
      />
    </ListenSection>
  );
}
