import { useVirtualizer } from '@tanstack/react-virtual';
import { ListPlusIcon } from 'lucide-react';
import { useRef } from 'react';

import {
  useTranslation,
  type ParseKeys,
  type TFunction,
} from '@tahti-player/i18n';
import { Button, TabLabel, Tabs, Tooltip } from '@tahti-player/ui';

import {
  formatLibrarySize,
  formatTotalDuration,
  pluralTracks,
} from '../lib/libraryFormat';
import type {
  NativeFacetGroup,
  NativeFacetKind,
  NativeLibraryTotals,
} from '../lib/nativeLibrary';
import { libraryT } from '../lib/webT';

const FACET_VIRTUALIZE_AT = 40;
const FACET_ROW_ESTIMATE_PX = 52;
const FACET_ROW_GAP_PX = 4;
const FACET_OVERSCAN = 8;

export type BrowseKind = 'tracks' | 'playlists' | NativeFacetKind;

function browseTabs(
  t: TFunction<['web', 'library']>,
): Array<{ id: BrowseKind; label: string }> {
  return [
    { id: 'tracks', label: t('library:localLibraryBrowseMore.tracks') },
    { id: 'artists', label: t('library:localLibraryBrowseMore.artists') },
    { id: 'albums', label: t('library:localLibraryBrowseMore.albums') },
    { id: 'genres', label: t('library:localLibraryBrowseMore.genres') },
    { id: 'composers', label: t('library:localLibraryBrowseMore.composers') },
    { id: 'folders', label: t('library:localLibraryBrowseMore.folders') },
    { id: 'playlists', label: t('library:localLibraryBrowseMore.playlists') },
  ];
}

const FACET_GROUPS_LABEL = {
  artists: 'localLibraryBrowseBatch35.artistGroups',
  albums: 'localLibraryBrowseBatch35.albumGroups',
  genres: 'localLibraryBrowseBatch35.genreGroups',
  composers: 'localLibraryBrowseBatch35.composerGroups',
  folders: 'localLibraryBrowseBatch35.folderGroups',
} as const satisfies Record<NativeFacetKind, ParseKeys<'web'>>;

const UNKNOWN_LABEL = {
  artists: 'localLibraryBrowseBatch35.unknownArtist',
  albums: 'localLibraryBrowseBatch35.unknownAlbum',
  genres: 'localLibraryBrowseBatch35.noGenre',
  composers: 'localLibraryBrowseBatch35.noComposer',
  folders: 'localLibraryBrowseBatch35.looseFiles',
} as const satisfies Record<NativeFacetKind, ParseKeys<'web'>>;

export function BrowseTabs({
  value,
  onChange,
}: {
  value: BrowseKind;
  onChange: (kind: BrowseKind) => void;
}) {
  const { t } = useTranslation(['web', 'library']);
  return (
    <Tabs.Root
      selectedIndex={Math.max(
        0,
        browseTabs(t).findIndex((item) => item.id === value),
      )}
      onChange={(index) => {
        const next = browseTabs(t)[index];
        if (next) {
          onChange(next.id);
        }
      }}
    >
      <Tabs.List
        aria-label={t('library:localLibraryBrowse.browseLocalLibrary')}
        className="overflow-x-auto"
      >
        {browseTabs(t).map((item) => (
          <Tabs.Tab key={item.id}>
            <TabLabel>{item.label}</TabLabel>
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}

export function LibraryTotalsLine({
  totals,
}: {
  totals: NativeLibraryTotals | null;
}) {
  const { t } = useTranslation(['web', 'library']);
  if (!totals || totals.trackCount === 0) {
    return null;
  }
  return (
    <p
      className="text-foreground-secondary text-xs"
      data-testid="library-totals"
    >
      {t('localLibraryBrowseBatch35.totalsOnDevice', {
        tracks: pluralTracks(totals.trackCount),
        duration: formatTotalDuration(totals.durationSec),
        size: formatLibrarySize(totals.sizeBytes),
      })}
    </p>
  );
}

export function facetTitle(kind: NativeFacetKind, group: NativeFacetGroup) {
  if (!group.name) {
    return libraryT()(UNKNOWN_LABEL[kind]);
  }
  if (kind === 'folders') {
    const trimmed = group.name.replace(/[\\/]+$/, '');
    return trimmed.split(/[\\/]/).pop() || group.name;
  }
  return group.name;
}

function facetSubtitle(kind: NativeFacetKind, group: NativeFacetGroup) {
  const parts: string[] = [];
  if (kind === 'albums') {
    parts.push(
      group.secondary || libraryT()('localLibraryBrowseBatch35.unknownArtist'),
    );
    if (group.year) {
      parts.push(String(group.year));
    }
  }
  parts.push(
    pluralTracks(group.trackCount),
    formatTotalDuration(group.durationSec),
    formatLibrarySize(group.sizeBytes),
  );
  return parts.join(' · ');
}

function FacetGroupRow({
  kind,
  group,
  onSelect,
  onAddToPlaylist,
}: {
  kind: NativeFacetKind;
  group: NativeFacetGroup;
  onSelect: (group: NativeFacetGroup) => void;
  onAddToPlaylist?: (group: NativeFacetGroup) => void;
}) {
  const { t } = useTranslation(['web', 'library']);
  return (
    <div className="flex items-center gap-1">
      <Tooltip
        content={group.name}
        side="top"
        disabled={kind !== 'folders'}
        wrapperClassName="flex min-w-0 flex-1"
      >
        <Button
          variant="text"
          className="border-border h-auto w-full min-w-0 justify-start rounded-md border px-2 py-1.5 text-left"
          onClick={() => onSelect(group)}
        >
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">
              {facetTitle(kind, group)}
            </span>
            <span className="text-foreground-secondary truncate text-xs font-normal">
              {facetSubtitle(kind, group)}
            </span>
          </span>
        </Button>
      </Tooltip>
      {onAddToPlaylist ? (
        <Tooltip
          content={t('library:localLibraryBrowse.addToPlaylist')}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="text"
            aria-label={libraryT()('a11yNamed.addToPlaylist', {
              name: facetTitle(kind, group),
            })}
            onClick={() => onAddToPlaylist(group)}
          >
            <ListPlusIcon size={14} aria-hidden />
          </Button>
        </Tooltip>
      ) : null}
    </div>
  );
}

export function FacetGroupList({
  kind,
  groups,
  onSelect,
  onAddToPlaylist,
}: {
  kind: NativeFacetKind;
  groups: NativeFacetGroup[];
  onSelect: (group: NativeFacetGroup) => void;
  /** Adds every track in the group to a local playlist. */
  onAddToPlaylist?: (group: NativeFacetGroup) => void;
}) {
  const { t } = useTranslation(['web', 'library']);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const virtualize = groups.length > FACET_VIRTUALIZE_AT;
  const virtualizer = useVirtualizer({
    count: virtualize ? groups.length : 0,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => FACET_ROW_ESTIMATE_PX,
    getItemKey: (index) =>
      `${groups[index]?.name ?? ''}\u0000${groups[index]?.secondary ?? ''}`,
    gap: FACET_ROW_GAP_PX,
    overscan: FACET_OVERSCAN,
  });

  if (!virtualize) {
    return (
      <ul
        className="tahti-hide-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
        aria-label={t(FACET_GROUPS_LABEL[kind])}
      >
        {groups.map((group) => (
          <li key={`${group.name}\u0000${group.secondary}`}>
            <FacetGroupRow
              kind={kind}
              group={group}
              onSelect={onSelect}
              onAddToPlaylist={onAddToPlaylist}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      ref={viewportRef}
      className="tahti-hide-scrollbar min-h-0 flex-1 overflow-y-auto"
      role="list"
      aria-label={t(FACET_GROUPS_LABEL[kind])}
    >
      <div
        className="relative w-full"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map((row) => {
          const group = groups[row.index];
          if (!group) {
            return null;
          }
          return (
            <div
              key={row.key}
              role="listitem"
              data-index={row.index}
              ref={virtualizer.measureElement}
              className="absolute top-0 left-0 w-full"
              style={{ transform: `translateY(${row.start}px)` }}
            >
              <FacetGroupRow
                kind={kind}
                group={group}
                onSelect={onSelect}
                onAddToPlaylist={onAddToPlaylist}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
