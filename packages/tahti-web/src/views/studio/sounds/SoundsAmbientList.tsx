import { Link } from '@tanstack/react-router';
import { BarChart3Icon, DownloadIcon, RotateCcwIcon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  EditIconButton,
  InlineError,
  Tooltip,
} from '@tahti-player/ui';

import type { StudioSound } from '../../../api/studio-types';
import { AddToPlaylistButton } from '../../../components/AddToPlaylistButton';
import {
  AmbientTrackList,
  type AmbientTrackListItem,
} from '../../../components/AmbientTrackList';
import { EmbedTrackRow } from '../../../components/EmbedTrackRow';
import { StudioSoundRowMenu } from '../../../components/StudioSoundRowMenu';
import {
  canRetrySoundProcessing,
  useRetrySoundProcessing,
} from '../../../hooks/useRetrySoundProcessing';
import { embedSrcFor, type EmbedProvider } from '../../../lib/embedSrc';
import { dateLocaleTag } from '../../../lib/locale';
import { persistSoftCover } from '../../../lib/persistSoftCover';
import { formatDuration } from '../../../lib/playableToTrack';
import { usePlayerStore } from '../../../stores/playerStore';
import { isProcessingSound, isRightsHeld } from './soundProcessing';
import { SoundsListTable } from './SoundsListTable';
import { soundStatusExtras } from './soundStatusExtras';
import type { StudioSoundsState } from './useStudioSoundsState';

export function formatUploadDate(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat(dateLocaleTag(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/** The extras are written as ", 3 min" tails; with nothing before them the
 * first one leads the line. */
function leadingCapital(line: string): string {
  const trimmed = line.replace(/^,\s*/, '');
  return trimmed.charAt(0).toLocaleUpperCase() + trimmed.slice(1);
}

/** Public totals for one of your tracks, when the API sent them. */
export function soundRowStats(item: StudioSound) {
  if (
    item.playCount == null &&
    item.likeCount == null &&
    item.downloadCount == null
  ) {
    return undefined;
  }
  return {
    releaseDate: item.releasedAt ?? item.createdAt ?? null,
    likes: item.likeCount,
    plays: item.playCount,
    downloads: item.downloadCount,
    comments: item.commentCount,
  };
}

function isEmbedSound(item: StudioSound): boolean {
  return Boolean(item.embedProvider && item.embedUri);
}

export function SoundTitle({ item }: { item: StudioSound }) {
  return (
    <Link to="/t/$id" params={{ id: item.id }} className="hover:underline">
      {item.title}
    </Link>
  );
}

/** Pill for a track that needs a second look: still processing, failed or
 * private. A public, ready track gets none. */
export function SoundStatusPill({ item }: { item: StudioSound }) {
  const { t } = useTranslation(['web', 'studio']);
  if (isRightsHeld(item)) {
    return (
      <Badge
        variant="pill"
        color="red"
        data-testid="sound-status-pill"
        data-status="rights-held"
      >
        {t('studio:library.rightsHeld')}
      </Badge>
    );
  }
  if (item.rightsState === 'CHECKING') {
    return (
      <Badge
        variant="pill"
        color="yellow"
        animated
        data-testid="sound-status-pill"
        data-status="rights-checking"
      >
        {t('studio:library.rightsChecking')}
      </Badge>
    );
  }
  if (isProcessingSound(item)) {
    return (
      <Badge
        variant="pill"
        color="yellow"
        animated
        data-testid="sound-status-pill"
        data-status="processing"
      >
        {t('studio:library.processing')}
      </Badge>
    );
  }
  if (item.status === 'ERROR') {
    return (
      <Badge
        variant="pill"
        color="red"
        data-testid="sound-status-pill"
        data-status="failed"
      >
        {t('studio:library.processingFailed')}
      </Badge>
    );
  }
  const isPublic = item.isPublic ?? item.visibility === 'PUBLIC';
  if (isPublic) {
    return null;
  }
  return (
    <Badge
      variant="pill"
      color="secondary"
      data-testid="sound-status-pill"
      data-status="private"
    >
      {t('studio:library.statusPrivate')}
    </Badge>
  );
}

export function SoundStatusLine({
  item,
  showUploaded = true,
}: {
  item: StudioSound;
  /** Off when the row's stats already show the date with a clock icon. */
  showUploaded?: boolean;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const failed = item.status === 'ERROR';
  const uploaded = showUploaded ? formatUploadDate(item.createdAt) : null;
  const line = leadingCapital(
    [
      uploaded ? t('studio:library.uploadedOnLead', { date: uploaded }) : '',
      soundStatusExtras(item, t),
    ].join(''),
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-foreground-secondary text-xs">{line}</p>
        {isProcessingSound(item) ? null : <SoundStatusPill item={item} />}
      </div>
      {failed && item.processingError ? (
        <InlineError textSize="xs" announce={false}>
          {item.processingError}
        </InlineError>
      ) : null}
      {isRightsHeld(item) ? (
        <InlineError textSize="xs" announce={false}>
          {t('studio:library.rightsHeldHelp')}
        </InlineError>
      ) : null}
    </>
  );
}

function SoundStatusWithRetry({
  item,
  retry,
  showUploaded,
}: {
  item: StudioSound;
  showUploaded: boolean;
  retry: {
    retry: (item: Pick<StudioSound, 'id' | 'title'>) => Promise<void>;
    retryingId: string | null;
  };
}) {
  const { t } = useTranslation(['web', 'studio']);
  return (
    <>
      <SoundStatusLine item={item} showUploaded={showUploaded} />
      {canRetrySoundProcessing(item) ? (
        <Button
          size="xs"
          variant="secondary"
          disabled={retry.retryingId === item.id}
          onClick={() => void retry.retry(item)}
          aria-label={t('studio:library.soundRetryAria', { title: item.title })}
          className="mt-1"
        >
          <RotateCcwIcon size={14} aria-hidden className="mr-1" />
          {t('studio:library.soundRetry')}
        </Button>
      ) : null}
    </>
  );
}

/** Studio actions only — play lives on AmbientTrackRow (hosted) or EmbedTrackRow. */
function SoundRowActions({
  item,
  state,
}: {
  item: StudioSound;
  state: StudioSoundsState;
}) {
  const {
    busyId,
    downloadItem,
    togglePin,
    makePublic,
    setEditingId,
    setStatsItem,
    setPendingDeleteItem,
  } = state;
  const { t } = useTranslation(['web', 'studio']);
  const hasEmbed = isEmbedSound(item);

  return (
    <div
      className="relative flex max-w-full min-w-0 flex-wrap items-center gap-2"
      data-testid="sound-row-actions"
    >
      {!hasEmbed ? (
        <Tooltip
          content={t('studio:soundsAmbientList.downloadOriginal')}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="text"
            disabled={busyId === item.id}
            onClick={() => void downloadItem(item)}
            aria-label={t('actions.downloadItem', { title: item.title })}
          >
            <DownloadIcon size={14} aria-hidden />
          </Button>
        </Tooltip>
      ) : null}
      <EditIconButton
        variant="text"
        label={t('studio:actions.editNamed', { name: item.title })}
        onClick={() => setEditingId(item.id)}
      />
      <Tooltip content={t('studio:soundsAmbientList.stats')} side="top">
        <Button
          size="icon-sm"
          variant="text"
          onClick={() => setStatsItem(item)}
          aria-label={t('studio:soundsAmbientListLabels.showStatsForTitle', {
            title: item.title,
          })}
        >
          <BarChart3Icon size={14} aria-hidden />
        </Button>
      </Tooltip>
      <AddToPlaylistButton soundId={item.id} trackTitle={item.title} />
      <StudioSoundRowMenu
        item={item}
        busy={busyId === item.id}
        hasEmbed={hasEmbed}
        onTogglePin={() => void togglePin(item)}
        onDelete={() => setPendingDeleteItem(item)}
        onMakePublic={() => void makePublic(item)}
      />
    </div>
  );
}

function toHostedListItem(
  item: StudioSound,
  state: StudioSoundsState,
  playback: {
    currentId: string | null;
    status: string;
  },
  retry: {
    retry: (item: Pick<StudioSound, 'id' | 'title'>) => Promise<void>;
    retryingId: string | null;
  },
): AmbientTrackListItem {
  const { togglePlayItem, playEmbedItem } = state;
  const embedSrc =
    item.embedProvider && item.embedUri
      ? embedSrcFor(item.embedProvider, item.embedUri)
      : null;
  const playerId = `sound:${item.id}`;
  const isCurrent = playback.currentId === playerId;
  const isPlaying =
    isCurrent &&
    (playback.status === 'playing' || playback.status === 'loading');
  const peaks = item.peaks ?? null;

  const titleNode: ReactNode = <SoundTitle item={item} />;
  const stats = soundRowStats(item);
  const statusLine: ReactNode = (
    <SoundStatusWithRetry
      item={item}
      retry={retry}
      showUploaded={!stats?.releaseDate}
    />
  );

  return {
    headingLevel: 2,
    id: item.id,
    trackId: playerId,
    title: item.title,
    titleNode,
    artist: item.artistName?.trim() || 'You',
    coverUrl: item.bannerUrl,
    genreLabel: item.genre ?? undefined,
    durationLabel:
      item.durationSec != null ? formatDuration(item.durationSec) : undefined,
    durationInMeta: true,
    durationSec: item.durationSec ?? null,
    stats,
    statsVariant: 'pills',
    processing: isProcessingSound(item),
    peaks,
    progress: 0,
    isPlaying,
    isCurrent,
    onPlay: isProcessingSound(item)
      ? undefined
      : () => {
          if (embedSrc) {
            playEmbedItem(item);
            return;
          }
          togglePlayItem(item.id, item.title);
        },
    actions: (
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        <SoundRowActions item={item} state={state} />
        <div className="min-w-0">{statusLine}</div>
      </div>
    ),
  };
}

function EmbedSoundCard({
  item,
  state,
}: {
  item: StudioSound;
  state: StudioSoundsState;
}) {
  const provider = item.embedProvider as EmbedProvider;
  const embedUri = item.embedUri!;

  return (
    <li className="flex flex-col gap-2" data-testid="sounds-embed-card">
      <EmbedTrackRow
        title={item.title}
        provider={provider}
        embedUri={embedUri}
        artworkUrl={item.bannerUrl}
        sourceUrl={item.embedSourceUrl}
        onSoftArtwork={(url) => void persistSoftCover(item.id, url)}
        as="div"
        actions={<SoundRowActions item={item} state={state} />}
      />
    </li>
  );
}

/** Library → Sounds: hosted tracks as ambient rows; embeds in their own list. */
export function SoundsAmbientList({
  items,
  state,
}: {
  items: StudioSound[];
  state: StudioSoundsState;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const currentId = usePlayerStore((s) => s.currentId);
  const status = usePlayerStore((s) => s.status);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const { retry, retryingId } = useRetrySoundProcessing((id) =>
    state.setItems((prev) =>
      prev.map((sound) =>
        sound.id === id
          ? { ...sound, status: 'PENDING', processingError: null }
          : sound,
      ),
    ),
  );

  const hosted = useMemo(
    () => items.filter((item) => !isEmbedSound(item)),
    [items],
  );
  const embeds = useMemo(() => items.filter(isEmbedSound), [items]);
  const baseItems = useMemo(
    () =>
      hosted.map((item) =>
        toHostedListItem(
          item,
          state,
          { currentId, status },
          { retry, retryingId },
        ),
      ),
    [hosted, state, currentId, status, retry, retryingId],
  );
  const listItems = useMemo(
    () =>
      duration > 0
        ? baseItems.map((item) =>
            item.trackId === currentId
              ? {
                  ...item,
                  progress: currentTime / duration,
                  onSeek: (fraction: number) => seekTo(fraction * duration),
                }
              : item,
          )
        : baseItems,
    [baseItems, currentId, currentTime, duration, seekTo],
  );

  return (
    <div className="flex flex-col gap-8">
      {hosted.length > 0 || embeds.length === 0 ? (
        <AmbientTrackList
          items={listItems}
          defaultDensity="comfortable"
          hideCount
          hideViewPicker
          emptyMessage={
            embeds.length > 0
              ? t('studio:soundsAmbientListStates.noHostedSoundsMatchThese')
              : t('studio:soundsAmbientListStates.noSoundsMatchTheseFilters')
          }
          renderList={() => <SoundsListTable items={hosted} state={state} />}
        />
      ) : null}

      {embeds.length > 0 ? (
        <section
          className="flex flex-col gap-3"
          aria-labelledby="sounds-embeds-heading"
          data-testid="sounds-embeds-section"
        >
          <div>
            <h2
              id="sounds-embeds-heading"
              className="font-display text-lg font-bold tracking-tight"
            >
              {t('studio:soundsAmbientList.embeds')}
            </h2>
            <p className="text-foreground-secondary mt-1 text-sm">
              hearthis.at, Spotify, Mixcloud and Bandcamp play in the provider
              widget — listed separately so they are not mixed with hosted
              waveforms.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {embeds.map((item) => (
              <EmbedSoundCard key={item.id} item={item} state={state} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
