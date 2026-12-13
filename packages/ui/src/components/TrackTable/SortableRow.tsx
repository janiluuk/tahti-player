import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Row } from '@tanstack/react-table';

import { Track } from '@tahti-player/model';

import { TrackRowView } from './TrackRowView';

type SortableRowProps<T extends Track = Track> = {
  row: Row<T>;
  itemId: string;
  isReorderable?: boolean;
  isCurrent?: boolean;
  style?: React.CSSProperties;
};

export function SortableRow<T extends Track = Track>({
  row,
  itemId,
  isReorderable = false,
  isCurrent = false,
  style: externalStyle,
}: SortableRowProps<T>) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: itemId,
    disabled: !isReorderable,
    attributes: { role: 'row' },
  });

  return (
    <TrackRowView
      row={row}
      isCurrent={isCurrent}
      isReorderable={isReorderable}
      isDragging={isDragging}
      nodeRef={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        ...externalStyle,
      }}
      dragProps={{ ...attributes, ...listeners }}
    />
  );
}
