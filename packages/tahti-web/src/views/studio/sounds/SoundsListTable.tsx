import { memo, useMemo } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  CatalogTable,
  MediaArtwork,
  TrackProcessing,
  type CatalogColumn,
  type CatalogSort,
} from '@tahti-player/ui';

import type { StudioSound } from '../../../api/studio-types';
import {
  soundIsPublic,
  StudioSoundRowMenu,
} from '../../../components/StudioSoundRowMenu';
import { usePersistedCatalogTable } from '../../../hooks/usePersistedCatalogTable';
import { usePhoneViewport } from '../../../hooks/usePhoneViewport';
import { EMBED_PROVIDER_LABEL, embedSrcFor } from '../../../lib/embedSrc';
import { formatDuration } from '../../../lib/playableToTrack';
import { studioT } from '../../../lib/webT';
import { usePlayerStore } from '../../../stores/playerStore';
import { isProcessingSound } from './soundProcessing';
import { formatUploadDate, SoundTitle } from './SoundsAmbientList';
import type { StudioSoundsState } from './useStudioSoundsState';

const dash = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === '' ? '—' : String(value);

function visibilityLabel(sound: StudioSound): string {
  if (sound.visibility === 'UNLISTED') {
    return studioT()('studio:soundsListTableStates.unlisted');
  }
  if (sound.visibility === 'STASH') {
    return studioT()('studio:soundsListTableStates.stash');
  }
  if (sound.visibility === 'PRIVATE') {
    return studioT()('studio:soundsListTableStates.private');
  }
  return sound.isPublic === false
    ? studioT()('studio:soundsListTableStates.private')
    : studioT()('studio:soundsListTableStates.public');
}

function statusCell(sound: StudioSound) {
  if (isProcessingSound(sound)) {
    return <TrackProcessing label={studioT()('studio:library.processing')} />;
  }
  if (sound.status === 'ERROR') {
    return (
      <Badge variant="pill" color="red">
        {studioT()('studio:soundsListTableText.failed')}
      </Badge>
    );
  }
  return (
    <span className="text-foreground-secondary text-xs">
      {studioT()('studio:soundsListTableText.ready')}
    </span>
  );
}

/** Phones show status under the title instead of in columns, and only when
 * it needs attention: processing, failed, or not public. */
function statusBadge(sound: StudioSound) {
  if (isProcessingSound(sound)) {
    return <TrackProcessing label={studioT()('studio:library.processing')} />;
  }
  if (sound.status === 'ERROR') {
    return (
      <Badge variant="pill" color="red">
        {studioT()('studio:soundsListTableText.failed')}
      </Badge>
    );
  }
  if (soundIsPublic(sound)) {
    return null;
  }
  return (
    <Badge variant="pill" color="secondary" data-status="private">
      {visibilityLabel(sound)}
    </Badge>
  );
}

const SORT_VALUE: Record<string, (sound: StudioSound) => string | number> = {
  title: (sound) => sound.title.toLowerCase(),
  status: (sound) => sound.status,
  duration: (sound) => sound.durationSec ?? -1,
  genre: (sound) => (sound.genre ?? '').toLowerCase(),
  uploaded: (sound) => sound.createdAt ?? '',
  visibility: (sound) => visibilityLabel(sound),
};

function sortSounds(
  sounds: StudioSound[],
  sort: CatalogSort | null,
): StudioSound[] {
  const value = sort ? SORT_VALUE[sort.columnId] : undefined;
  if (!sort || !value) {
    return sounds;
  }
  const direction = sort.descending ? -1 : 1;
  return [...sounds].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    return left < right ? -direction : left > right ? direction : 0;
  });
}

const soundRowId = (sound: StudioSound) => sound.id;
const soundRowLabel = (sound: StudioSound) => sound.title;

/** Library → Sounds as a plain data table: a mini cover that previews the
 * track, then one column per field. Columns, widths and sort are kept on
 * this device. */
function SoundsListTableView({
  items,
  state,
}: {
  items: StudioSound[];
  state: StudioSoundsState;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const currentId = usePlayerStore((s) => s.currentId);
  const status = usePlayerStore((s) => s.status);
  const isPhone = usePhoneViewport();
  const {
    togglePlayItem,
    playEmbedItem,
    busyId,
    togglePin,
    makePublic,
    setPendingDeleteItem,
    selectedIds,
    setSelectedIds,
  } = state;

  const columns = useMemo<CatalogColumn<StudioSound>[]>(
    () => [
      {
        id: 'title',
        header: t('studio:soundsListTableStates.title'),
        width: 320,
        sortable: true,
        required: true,
        render: (sound) => {
          const embedSrc =
            sound.embedProvider && sound.embedUri
              ? embedSrcFor(sound.embedProvider, sound.embedUri)
              : null;
          const isCurrent = currentId === `sound:${sound.id}`;
          const isPlaying =
            isCurrent && (status === 'playing' || status === 'loading');
          return (
            <span className="flex min-w-0 items-center gap-2">
              <MediaArtwork
                src={sound.bannerUrl ?? undefined}
                alt=""
                seed={sound.id}
                size="sm"
                className="size-8 min-w-8 rounded-sm"
                isPlaying={isPlaying && status !== 'loading'}
                isLoading={isCurrent && status === 'loading'}
                playDisabled={isProcessingSound(sound)}
                playLabel={t('studio:soundsListTableStates.preview', {
                  title: sound.title,
                })}
                pauseLabel={studioT()('a11yNamed.pause', { name: sound.title })}
                onPlay={() =>
                  embedSrc
                    ? playEmbedItem(sound)
                    : togglePlayItem(sound.id, sound.title)
                }
              />
              {isPhone ? (
                <span className="flex min-w-0 flex-col items-start gap-0.5">
                  <span className="max-w-full min-w-0 truncate">
                    <SoundTitle item={sound} />
                  </span>
                  <span data-testid="sound-row-status-badge">
                    {statusBadge(sound)}
                  </span>
                </span>
              ) : (
                <span className="min-w-0 truncate">
                  <SoundTitle item={sound} />
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: 'status',
        header: t('studio:soundsListTableStates.status'),
        width: 120,
        sortable: true,
        render: statusCell,
      },
      {
        id: 'duration',
        header: t('studio:soundsListTableStates.length'),
        width: 90,
        sortable: true,
        align: 'right',
        render: (sound) =>
          sound.durationSec != null ? formatDuration(sound.durationSec) : '—',
      },
      {
        id: 'genre',
        header: t('studio:soundsListTableStates.genre'),
        width: 140,
        sortable: true,
        render: (sound) => dash(sound.genre),
      },
      {
        id: 'uploaded',
        header: t('studio:soundsListTableStates.uploaded'),
        width: 130,
        sortable: true,
        render: (sound) => dash(formatUploadDate(sound.createdAt)),
      },
      {
        id: 'visibility',
        header: t('studio:soundsListTableStates.visibility'),
        width: 110,
        sortable: true,
        render: visibilityLabel,
      },
      {
        id: 'downloads',
        header: t('studio:soundsListTableStates.downloads'),
        width: 110,
        render: (sound) =>
          sound.downloadsEnabled === false
            ? t('studio:soundsListTableStates.off')
            : t('studio:soundsListTableStates.on'),
      },
      {
        id: 'access',
        header: t('studio:soundsListTableStates.access'),
        width: 130,
        hiddenByDefault: true,
        render: (sound) =>
          sound.accessMode === 'SUBSCRIBERS_ONLY'
            ? t('studio:soundsListTableStates.subscribers')
            : sound.accessMode === 'PURCHASE'
              ? t('studio:soundsListTableStates.forSale')
              : t('studio:soundsListTableStates.free'),
      },
      {
        id: 'source',
        header: t('studio:soundsListTableStates.source'),
        width: 120,
        hiddenByDefault: true,
        render: (sound) =>
          sound.embedProvider
            ? (EMBED_PROVIDER_LABEL[sound.embedProvider] ?? sound.embedProvider)
            : t('studio:soundsListTableStates.upload'),
      },
    ],
    [currentId, status, togglePlayItem, playEmbedItem, t, isPhone],
  );

  const table = usePersistedCatalogTable('tahti.librarySounds.table', columns);
  const shownColumns = useMemo(
    () =>
      isPhone
        ? columns.filter(
            (column) => column.id !== 'status' && column.id !== 'visibility',
          )
        : columns,
    [columns, isPhone],
  );
  const rows = useMemo(
    () => sortSounds(items, table.sort),
    [items, table.sort],
  );

  return (
    <CatalogTable
      columns={shownColumns}
      view={table.view}
      onViewChange={table.setView}
      rows={rows}
      total={rows.length}
      hideCount
      rowHeight={isPhone ? 60 : undefined}
      getRowId={soundRowId}
      getRowLabel={soundRowLabel}
      sort={table.sort}
      onSortChange={table.setSort}
      selectedIds={selectedIds}
      onSelectedIdsChange={setSelectedIds}
      hideSelectionChrome
      layouts={table.layouts}
      renderActions={(sound) => (
        <StudioSoundRowMenu
          item={sound}
          busy={busyId === sound.id}
          hasEmbed={Boolean(sound.embedProvider && sound.embedUri)}
          onTogglePin={() => void togglePin(sound)}
          onDelete={() => setPendingDeleteItem(sound)}
          onMakePublic={() => void makePublic(sound)}
        />
      )}
    />
  );
}

export const SoundsListTable = memo(SoundsListTableView);
