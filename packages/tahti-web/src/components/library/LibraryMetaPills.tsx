import type { ComponentProps } from 'react';

import type { TFunction } from '@tahti-player/i18n';
import { Badge } from '@tahti-player/ui';

import { cn } from '../../lib/cn';

type BadgeColor = NonNullable<ComponentProps<typeof Badge>['color']>;

export type LibraryMetaPill = {
  id: string;
  label: string;
  color?: BadgeColor;
};

/** A library row's facts (type, size, status, shares) as wrapping pills, so
 * they stay scannable and never run off a phone-width row. */
export function LibraryMetaPills({
  pills,
  className,
}: {
  pills: LibraryMetaPill[];
  className?: string;
}) {
  if (pills.length === 0) {
    return null;
  }
  return (
    <ul
      className={cn('flex flex-wrap items-center gap-1.5', className)}
      data-testid="library-meta-pills"
    >
      {pills.map((pill) => (
        <li key={pill.id}>
          <Badge variant="pill" color={pill.color ?? 'secondary'}>
            {pill.label}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function libraryStatusPill(
  status: string | null | undefined,
  t: TFunction<'web'>,
): LibraryMetaPill | null {
  switch (status) {
    case 'READY':
      return { id: 'status', label: t('library.statusReady'), color: 'green' };
    case 'PROCESSING':
      return {
        id: 'status',
        label: t('library.statusProcessing'),
        color: 'yellow',
      };
    case 'PENDING':
      return {
        id: 'status',
        label: t('library.statusPending'),
        color: 'yellow',
      };
    case 'ERROR':
      return { id: 'status', label: t('library.statusError'), color: 'red' };
    default:
      return status ? { id: 'status', label: status } : null;
  }
}

export function formatFileSize(bytes: number | string | null | undefined) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  if (value >= 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(value / 1024))} KB`;
}
