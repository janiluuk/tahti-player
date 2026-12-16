import { LibraryIcon, ListFilterIcon, UploadIcon, XIcon } from 'lucide-react';
import type { MutableRefObject } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, EmptyState, FilterBar } from '@tahti-player/ui';

import type { usePersistedCatalogTable } from '../../hooks/usePersistedCatalogTable';
import {
  type NativeFacetFilter,
  type NativeFacetGroup,
  type NativeFacetKind,
  type NativeImportProvider,
  type NativeLibraryImportProgress,
  type NativeLibraryRoot,
  type NativeLibraryTotals,
  type NativeLibraryTrack,
  type TahtiNativeLibrary,
} from '../../lib/nativeLibrary';
import {
  BrowseTabs,
  FacetGroupList,
  facetTitle,
  LibraryTotalsLine,
  type BrowseKind,
} from '../LocalLibraryBrowse';
import { LocalLibraryTools } from '../LocalLibraryTools';
import { LocalPlaylists } from '../LocalPlaylists';
import { PageEmpty } from '../PageStates';
import { BrowserLocalFiles } from './BrowserLocalFiles';
import { LibraryRootsBlock } from './LibraryRootsBlock';
import { NativeTrackTable } from './NativeTrackTable';
import type { TrackBatchDialog } from './TrackBatchDialogs';
import type { useSelectionActions } from './useSelectionActions';

type Props = {
  library: TahtiNativeLibrary | null;
  busy: boolean;
  progress: NativeLibraryImportProgress | null;
  unavailableCount: number;
  roots: NativeLibraryRoot[];
  watching: boolean;
  rootBusy: string | 'add' | 'rescan' | null;
  totals: NativeLibraryTotals | null;
  browseKind: BrowseKind;
  openPlaylistId: string | null;
  facetFilter: NativeFacetFilter | null;
  facetGroups: NativeFacetGroup[];
  facetLoading: boolean;
  query: string;
  activeFilterCount: number;
  tracks: NativeLibraryTrack[];
  total: number;
  loading: boolean;
  error: string | null;
  hasActiveScope: boolean;
  table: ReturnType<typeof usePersistedCatalogTable>;
  selection: ReturnType<typeof useSelectionActions>;
  initialScrollOffset: number;
  loadedCountRef: MutableRefObject<number>;
  onImportFiles: () => void;
  onImportFolder: () => void;
  /** Opens a provider set import; absent when the desktop build lacks it. */
  onImportSet?: (provider: NativeImportProvider) => void;
  /** Opens the hearthis.at set import; absent when the desktop build lacks it. */
  onImportItunes?: () => void;
  onRescanMissing: () => void;
  onCancelImport: () => void;
  onAddRoot: () => void;
  onRescanRoots: () => void;
  onRelinkRoot: (root: NativeLibraryRoot) => void;
  onStopWatchingRoot: (root: NativeLibraryRoot) => void;
  onChangeWatching: (enabled: boolean) => void;
  onRefresh: () => void;
  onBrowseKindChange: (kind: BrowseKind) => void;
  onOpenPlaylistChange: (id: string | null) => void;
  onFacetSelect: (group: NativeFacetGroup) => void;
  onFacetClear: () => void;
  onQueryChange: (query: string) => void;
  onFiltersOpen: () => void;
  onClearScope: () => void;
  onLoadMore: () => void;
  onPlay: (track: NativeLibraryTrack) => void;
  onQueue: (track: NativeLibraryTrack) => void;
  onReveal: (track: NativeLibraryTrack) => void;
  onConvert: (track: NativeLibraryTrack) => void;
  onRelink: (track: NativeLibraryTrack) => void;
  onInspect: (track: NativeLibraryTrack) => void;
  onBatchDialog: (kind: TrackBatchDialog['kind'], ids: string[]) => void;
  onRemove: (ids: string[], title: string | null) => void;
};

export function DesktopLibraryContent({
  library,
  busy,
  progress,
  unavailableCount,
  roots,
  watching,
  rootBusy,
  totals,
  browseKind,
  openPlaylistId,
  facetFilter,
  facetGroups,
  facetLoading,
  query,
  activeFilterCount,
  tracks,
  total,
  loading,
  error,
  hasActiveScope,
  table,
  selection,
  initialScrollOffset,
  loadedCountRef,
  onImportFiles,
  onImportFolder,
  onImportSet,
  onImportItunes,
  onRescanMissing,
  onCancelImport,
  onAddRoot,
  onRescanRoots,
  onRelinkRoot,
  onStopWatchingRoot,
  onChangeWatching,
  onRefresh,
  onBrowseKindChange,
  onOpenPlaylistChange,
  onFacetSelect,
  onFacetClear,
  onQueryChange,
  onFiltersOpen,
  onClearScope,
  onLoadMore,
  onPlay,
  onQueue,
  onReveal,
  onConvert,
  onRelink,
  onInspect,
  onBatchDialog,
  onRemove,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  if (!library) {
    return <BrowserLocalFiles />;
  }
  const kindLabel: Record<NativeFacetKind, string> = {
    artists: t('library:desktopLibraryContentBatch34.kindArtists'),
    albums: t('library:desktopLibraryContentBatch34.kindAlbums'),
    genres: t('library:desktopLibraryContentBatch34.kindGenres'),
    composers: t('library:desktopLibraryContentBatch34.kindComposers'),
    folders: t('library:desktopLibraryContentBatch34.kindFolders'),
  };
  const noGroups: Record<NativeFacetKind, string> = {
    artists: t('library:desktopLibraryContentBatch34.noArtistGroups'),
    albums: t('library:desktopLibraryContentBatch34.noAlbumGroups'),
    genres: t('library:desktopLibraryContentBatch34.noGenreGroups'),
    composers: t('library:desktopLibraryContentBatch34.noComposerGroups'),
    folders: t('library:desktopLibraryContentBatch34.noFolderGroups'),
  };
  const clearFilter: Record<NativeFacetKind, string> = {
    artists: t('library:desktopLibraryContentBatch34.clearArtistFilter'),
    albums: t('library:desktopLibraryContentBatch34.clearAlbumFilter'),
    genres: t('library:desktopLibraryContentBatch34.clearGenreFilter'),
    composers: t('library:desktopLibraryContentBatch34.clearComposerFilter'),
    folders: t('library:desktopLibraryContentBatch34.clearFolderFilter'),
  };
  const importFilesButton = (
    <Button size="sm" variant="secondary" onClick={onImportFiles}>
      <UploadIcon size={16} aria-hidden />
      {t('emptyActions.importFiles')}
    </Button>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          className="gap-1.5"
          variant="secondary"
          onClick={onImportFiles}
          disabled={busy}
        >
          <LibraryIcon size={15} aria-hidden />
          {busy
            ? t('library:desktopLibraryContentStates.working')
            : t('library:desktopLibraryContentStates.importFiles')}
        </Button>
        <Button variant="text" onClick={onImportFolder} disabled={busy}>
          {t('library:desktopLibraryContent.importFolder')}
        </Button>
        {onImportSet ? (
          <>
            <Button
              variant="text"
              onClick={() => onImportSet('hearthis')}
              disabled={busy}
            >
              {t('library:desktopLibraryContent.importHearthisAtSet')}
            </Button>
            <Button
              variant="text"
              onClick={() => onImportSet('soundcloud')}
              disabled={busy}
            >
              {t('library:desktopLibraryContent.importSoundcloudSet')}
            </Button>
          </>
        ) : null}
        {onImportItunes ? (
          <Button variant="text" onClick={onImportItunes} disabled={busy}>
            {t('library:desktopLibraryContent.importItunesLibrary')}
          </Button>
        ) : null}
        {unavailableCount > 0 ? (
          <Button variant="text" onClick={onRescanMissing} disabled={busy}>
            {t('library:desktopLibraryContentBatch34.checkMissingFiles', {
              n: unavailableCount,
            })}
          </Button>
        ) : null}
        {progress ? (
          <Button
            className="gap-1.5"
            variant="text"
            intent="danger"
            onClick={onCancelImport}
          >
            <XIcon size={14} aria-hidden />
            {t('library:desktopLibraryContent.cancel')}
          </Button>
        ) : null}
      </div>
      {progress ? (
        <p className="text-foreground-secondary text-xs">
          {t('library:desktopLibraryContentBatch34.importProgress', {
            done: progress.done,
            total: progress.total,
            imported: progress.imported,
          })}
          {progress.failed
            ? t('library:desktopLibraryContentBatch34.importFailed', {
                n: progress.failed,
              })
            : ''}
          {progress.skipped
            ? t('library:desktopLibraryContentBatch34.importSkipped', {
                n: progress.skipped,
              })
            : ''}
        </p>
      ) : null}
      <LibraryRootsBlock
        roots={roots}
        canToggleWatching={Boolean(library.setWatching)}
        watching={watching}
        rootBusy={rootBusy}
        loading={busy}
        onAdd={onAddRoot}
        onRescan={onRescanRoots}
        onRelink={onRelinkRoot}
        onStopWatching={onStopWatchingRoot}
        onChangeWatching={onChangeWatching}
      />
      <LocalLibraryTools library={library} onChanged={onRefresh} />
      <LibraryTotalsLine totals={totals} />
      <BrowseTabs value={browseKind} onChange={onBrowseKindChange} />
      {browseKind === 'playlists' ? (
        <LocalPlaylists
          library={library}
          openId={openPlaylistId}
          onOpenChange={onOpenPlaylistChange}
          onBrowseTracks={() => onBrowseKindChange('tracks')}
        />
      ) : browseKind !== 'tracks' && !facetFilter ? (
        facetGroups.length ? (
          <FacetGroupList
            kind={browseKind}
            groups={facetGroups}
            onSelect={onFacetSelect}
            onAddToPlaylist={selection.addGroupToPlaylist}
          />
        ) : (
          <PageEmpty
            title={facetLoading ? t('loading.loading') : noGroups[browseKind]}
            description={
              facetLoading
                ? undefined
                : t('library:desktopLibraryContentBatch34.importFilesToFill')
            }
            action={facetLoading ? undefined : importFilesButton}
            className="flex-1"
          />
        )
      ) : (
        <>
          {facetFilter ? (
            <div className="flex items-center gap-2">
              <Button
                className="gap-1.5"
                size="sm"
                variant="secondary"
                aria-label={clearFilter[facetFilter.kind]}
                onClick={onFacetClear}
              >
                <XIcon size={12} aria-hidden />
                {kindLabel[facetFilter.kind]}:{' '}
                {facetTitle(facetFilter.kind, {
                  name: facetFilter.value,
                  secondary: facetFilter.secondary ?? '',
                  year: null,
                  trackCount: 0,
                  durationSec: 0,
                  sizeBytes: 0,
                })}
              </Button>
            </div>
          ) : null}
          <FilterBar
            className="items-end"
            searchValue={query}
            onSearchChange={onQueryChange}
            searchFieldLabel={t(
              'library:desktopLibraryContent.searchDesktopLibrary',
            )}
            searchPlaceholder={t(
              'library:desktopLibraryContent.titleArtistAlbumGenreOr',
            )}
          >
            <Button
              className="gap-1.5"
              variant={activeFilterCount ? 'secondary' : 'text'}
              aria-label={
                activeFilterCount
                  ? t(
                      'library:desktopLibraryContentBatch34.filtersActiveLabel',
                      {
                        n: activeFilterCount,
                      },
                    )
                  : t('library:desktopLibraryContentBatch34.filters')
              }
              onClick={onFiltersOpen}
            >
              <ListFilterIcon size={15} aria-hidden />
              {activeFilterCount
                ? t('library:desktopLibraryContentBatch34.filtersCount', {
                    n: activeFilterCount,
                  })
                : t('library:desktopLibraryContentBatch34.filters')}
            </Button>
          </FilterBar>
          {tracks.length ? (
            <NativeTrackTable
              table={table}
              rows={tracks}
              total={total}
              loading={loading}
              busy={busy}
              selection={selection}
              initialScrollOffset={initialScrollOffset}
              loadedCountRef={loadedCountRef}
              onLoadMore={onLoadMore}
              onPlay={onPlay}
              onQueue={onQueue}
              onReveal={onReveal}
              onConvert={onConvert}
              onRelink={onRelink}
              onInspect={onInspect}
              onBatchDialog={onBatchDialog}
              onRemove={onRemove}
            />
          ) : error ? (
            <EmptyState
              size="sm"
              title={t('empties.desktopLibraryUnavailable')}
              description={error}
              action={
                <Button variant="secondary" onClick={onRefresh}>
                  {t('library:desktopLibraryContent.retry')}
                </Button>
              }
              className="flex-1"
            />
          ) : hasActiveScope && !loading && !busy ? (
            <PageEmpty
              title={t('empties.noTracksMatch')}
              description={t('empties.nothingInYourLibraryFitsThe')}
              action={
                <Button variant="secondary" onClick={onClearScope}>
                  {t('library:desktopLibraryContent.clearSearchAndFilters')}
                </Button>
              }
              className="flex-1"
            />
          ) : (
            <PageEmpty
              title={t('empties.desktopLibrary')}
              description={
                loading || busy
                  ? t('library:desktopLibraryContentStates.loadingLibrary')
                  : t(
                      'library:desktopLibraryContentStates.importFilesToBuildYour',
                    )
              }
              action={loading || busy ? undefined : importFilesButton}
              className="flex-1"
            />
          )}
        </>
      )}
    </>
  );
}
