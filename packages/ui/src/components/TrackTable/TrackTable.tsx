import type { DragEndEvent } from '@dnd-kit/core';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useMemo, useRef, useState, type ReactNode } from 'react';

import { Track } from '@tahti-player/model';

import { useOnDemandSelection } from '../../hooks/useOnDemandSelection';
import { cn } from '../../utils';
import { ScrollableArea } from '../ScrollableArea';
import { defaultDisplay, defaultFeatures } from './defaults';
import { useColumns } from './hooks/useColumns';
import { useGlobalFilter } from './hooks/useGlobalFilter';
import { useReorder } from './hooks/useReorder';
import { useRowSelection } from './hooks/useRowSelection';
import { useSorting } from './hooks/useSorting';
import { useVirtualRows } from './hooks/useVirtualRows';
import { Toolbar } from './Toolbar';
import { PlainTrackRow } from './TrackRowView';
import { TrackTableProvider } from './TrackTableContext';
import { TrackTableProps } from './types';
import { useReorderDnd } from './useReorderDnd';
import { getActionsColumn } from './utils/columns';
import { DEFAULT_OVERSCAN, DEFAULT_ROW_HEIGHT } from './utils/constants';
import { VirtualizedBody } from './VirtualizedBody';

const defaultGetItemId = <T extends Track>(track: T) => track.source.id;

export function TrackTable<T extends Track = Track>({
  tracks,
  getItemId = defaultGetItemId,
  labels,
  classes,
  display,
  features,
  actions = {},
  meta,
  rowHeight = DEFAULT_ROW_HEIGHT,
  overscan = DEFAULT_OVERSCAN,
  'aria-label': ariaLabel,
}: TrackTableProps<T>) {
  const resolvedFeatures = {
    ...defaultFeatures,
    ...features,
  };

  const resolvedDisplay = {
    ...defaultDisplay,
    ...display,
  };

  const { sorting, setSorting, isSorted } = useSorting();
  const itemIds = useMemo(
    () => tracks.map((t, i) => getItemId(t, i)),
    [tracks, getItemId],
  );
  const { onDragStart, onDragEnd } = useReorder({
    itemIds,
    onReorder: actions?.onReorder,
  });
  const { globalFilter, setGlobalFilter, globalFilterFn, hasFilter } =
    useGlobalFilter<T>();
  const rowSelection = useRowSelection(itemIds);
  const selection = useOnDemandSelection({
    selectable: Boolean(resolvedFeatures.selectable),
    selectedCount: rowSelection.selectedIds.length,
    onClear: rowSelection.clear,
  });

  const actionsColumn = useMemo(
    () =>
      getActionsColumn({
        tracks,
        displayQueueControls: resolvedDisplay.displayQueueControls,
        actions,
        meta,
      }),
    [tracks, resolvedDisplay.displayQueueControls, actions, meta],
  );

  const columns: ColumnDef<T>[] = useColumns<T>(
    {
      display: resolvedDisplay,
      labels,
      actions,
      features: {
        ...resolvedFeatures,
        selectable: selection.showCheckboxes,
      },
    },
    actionsColumn,
  );

  const table = useReactTable({
    columns,
    data: tracks,
    state: { sorting, globalFilter },
    enableSortingRemoval: true,
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    meta: {
      displayQueueControls: resolvedDisplay.displayQueueControls,
      displayThumbnail: resolvedDisplay.displayThumbnail,
      thumbnailSize: resolvedDisplay.thumbnailSize,
      displayArtist: resolvedDisplay.displayArtist,
      onAddToQueue: actions?.onAddToQueue,
      onToggleFavorite: actions?.onToggleFavorite,
      onRemove: actions?.onRemove,
      onEdit: actions?.onEdit,
      onOpenDetail: actions?.onOpenDetail,
      isTrackFavorite: meta?.isTrackFavorite,
      canFavoriteTrack: meta?.canFavoriteTrack,
      isCurrentTrack: meta?.isCurrentTrack,
      isTrackPlaying: meta?.isTrackPlaying,
      canPlayTrack: meta?.canPlayTrack,
      isTrackQueued: meta?.isTrackQueued,
      canEditTrack: meta?.canEditTrack,
      canOpenDetail: meta?.canOpenDetail,
      getTrackAnnotation: meta?.getTrackAnnotation,
      ContextMenuWrapper: meta?.ContextMenuWrapper,
      actionsWidthClass: actionsColumn.className,
      isRowSelected: rowSelection.isSelected,
      onToggleRowSelected: rowSelection.toggle,
      onToggleAllRows: rowSelection.toggleAll,
    },
  });

  const { rows } = table.getRowModel();
  const colCount = table.getVisibleFlatColumns().length;

  const scrollParentRef = useRef<HTMLDivElement | null>(null);
  const { virtualItems, paddingTop, paddingBottom } = useVirtualRows({
    count: rows.length,
    rowHeight,
    overscan,
    scrollParentRef,
  });

  const isReorderable = Boolean(
    resolvedFeatures?.reorderable && !isSorted && !hasFilter,
  );

  const dndItems = rows.map((row) => getItemId(row.original, row.index));
  const dnd = useReorderDnd(isReorderable);
  const ReorderLayer = isReorderable && dnd ? dnd.ReorderLayer : null;
  const Row = isReorderable && dnd ? dnd.SortableRow : PlainTrackRow;
  const awaitingDnd = isReorderable && !dnd;

  const testViewportHeight = rowHeight * 12;
  const [contextMenu, setContextMenu] = useState<{
    track: T;
    x: number;
    y: number;
  } | null>(null);
  const ContextMenuWrapper = meta?.ContextMenuWrapper;

  return (
    <TrackTableProvider
      value={{
        isReorderable,
        features: resolvedFeatures,
        actions,
        labels,
        getItemId,
        onRowContextMenu: ContextMenuWrapper
          ? (track, point) => setContextMenu({ track, ...point })
          : undefined,
      }}
    >
      <div className="@container flex h-full flex-col">
        <Toolbar
          filterValue={globalFilter}
          onFilterChange={setGlobalFilter}
          selectedIds={rowSelection.selectedIds}
          onClearSelection={rowSelection.clear}
          selection={selection}
          className="mb-2 shrink-0"
        />
        <ScrollableArea
          viewportRef={scrollParentRef}
          className="min-h-0 flex-1"
          testViewportHeight={testViewportHeight}
        >
          <ReorderWrap
            layer={ReorderLayer}
            items={dndItems}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd as (evt: DragEndEvent) => void}
          >
            <table
              role="table"
              aria-label={ariaLabel}
              aria-busy={awaitingDnd || undefined}
              className={cn(
                'border-border text-foreground relative w-full table-fixed border-(length:--border-width)',
                awaitingDnd && 'pointer-events-none',
                classes?.root,
              )}
            >
              {resolvedFeatures?.header && (
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr
                      key={headerGroup.id}
                      role="row"
                      className={cn(
                        'border-border border-b-(length:--border-width)',
                        classes?.header ?? 'bg-primary text-primary-foreground',
                      )}
                    >
                      {headerGroup.headers.map((header) =>
                        flexRender(header.column.columnDef.header, {
                          ...header.getContext(),
                          key: header.id,
                        }),
                      )}
                    </tr>
                  ))}
                </thead>
              )}
              <VirtualizedBody
                rows={rows}
                virtualItems={virtualItems}
                paddingTop={paddingTop}
                paddingBottom={paddingBottom}
                colSpan={colCount}
                rowHeight={rowHeight}
                renderRow={({ row, virtual }) => (
                  <Row
                    key={getItemId(row.original, row.index)}
                    row={row}
                    itemId={getItemId(row.original, row.index)}
                    style={{ height: rowHeight }}
                    isReorderable={isReorderable}
                    isCurrent={meta?.isCurrentTrack?.(row.original) ?? false}
                    data-index={virtual.index}
                  />
                )}
              />
            </table>
          </ReorderWrap>
        </ScrollableArea>
        {ContextMenuWrapper && contextMenu ? (
          <ContextMenuWrapper
            key={`${contextMenu.track.source.id}-${contextMenu.x}-${contextMenu.y}`}
            track={contextMenu.track}
            open
            onOpenChange={(open) => {
              if (!open) {
                setContextMenu(null);
              }
            }}
            align="start"
          >
            <span
              aria-hidden
              style={{
                position: 'fixed',
                left: contextMenu.x,
                top: contextMenu.y,
                width: 0,
                height: 0,
                pointerEvents: 'none',
              }}
            />
          </ContextMenuWrapper>
        ) : null}
      </div>
    </TrackTableProvider>
  );
}

function ReorderWrap({
  layer: Layer,
  items,
  onDragStart,
  onDragEnd,
  children,
}: {
  layer: (typeof import('./reorderDnd'))['ReorderLayer'] | null;
  items: string[];
  onDragStart?: () => void;
  onDragEnd?: (evt: DragEndEvent) => void;
  children: ReactNode;
}) {
  if (!Layer) {
    return <>{children}</>;
  }
  return (
    <Layer
      enabled
      items={items}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      {children}
    </Layer>
  );
}
