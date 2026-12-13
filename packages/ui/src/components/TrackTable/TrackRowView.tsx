import { flexRender, Row } from '@tanstack/react-table';
import type { CSSProperties, HTMLAttributes, Ref } from 'react';

import { Track } from '@tahti-player/model';

import { cn } from '../../utils';
import { MEDIA_ROW_GROUP } from '../MediaArtwork';
import { shouldHandleTrackContextMenu } from '../TrackContextMenu/shouldHandleTrackContextMenu';
import { useTrackTableContext } from './TrackTableContext';
import { trackRowClass } from './utils/rowClass';

type TrackRowViewProps<T extends Track = Track> = {
  row: Row<T>;
  isCurrent?: boolean;
  isReorderable?: boolean;
  isDragging?: boolean;
  style?: CSSProperties;
  nodeRef?: Ref<HTMLTableRowElement>;
  dragProps?: HTMLAttributes<HTMLTableRowElement>;
};

export function TrackRowView<T extends Track = Track>({
  row,
  isCurrent = false,
  isReorderable = false,
  isDragging = false,
  style,
  nodeRef,
  dragProps,
}: TrackRowViewProps<T>) {
  const { onRowContextMenu } = useTrackTableContext<T>();

  return (
    <tr
      data-testid="track-row"
      aria-current={isCurrent ? 'true' : undefined}
      ref={nodeRef}
      style={style}
      className={cn(
        'group/track-row select-none',
        MEDIA_ROW_GROUP,
        trackRowClass(row.index, isCurrent),
        {
          'z-50': isDragging,
          'cursor-grab': isReorderable,
        },
      )}
      onContextMenu={
        onRowContextMenu
          ? (event) => {
              if (!shouldHandleTrackContextMenu(event)) {
                return;
              }
              event.preventDefault();
              onRowContextMenu(row.original, {
                x: event.clientX,
                y: event.clientY,
              });
            }
          : undefined
      }
      {...(isReorderable ? dragProps : {})}
    >
      {row.getVisibleCells().map((cell) => (
        <Cell key={cell.id} cell={cell} />
      ))}
    </tr>
  );
}

/** A track row with no drag behaviour, so tables that cannot be reordered
 * never load dnd-kit. */
export function PlainTrackRow<T extends Track = Track>({
  row,
  isCurrent = false,
  style,
}: {
  row: Row<T>;
  itemId: string;
  isReorderable?: boolean;
  isCurrent?: boolean;
  style?: CSSProperties;
}) {
  return <TrackRowView row={row} isCurrent={isCurrent} style={style} />;
}

type CellProps<T extends Track> = {
  cell: ReturnType<Row<T>['getVisibleCells']>[number];
};

const Cell = <T extends Track>({ cell }: CellProps<T>) => {
  return flexRender(cell.column.columnDef.cell, cell.getContext());
};
