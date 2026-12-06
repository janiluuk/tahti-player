import { XIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { contentTypeLabel } from '../../../content/contentTypes';
import type { StudioSoundsState } from './useStudioSoundsState';

export function SoundActiveFilterChips({
  state,
}: {
  state: StudioSoundsState;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    query,
    setQuery,
    embedFilter,
    setEmbedFilter,
    contentTypeSelection,
    setContentTypeSelection,
    genreFilter,
    setGenreFilter,
    tagFilters,
    removeTagFilter,
    uploadedFrom,
    setUploadedFrom,
    uploadedTo,
    setUploadedTo,
    yearFilter,
    setUploadedYearFilter,
    bpmMin,
    setBpmMin,
    bpmMax,
    setBpmMax,
    keyFilter,
    setKeyFilter,
    statusFilter,
    setStatusFilter,
    visibilityFilter,
    setVisibilityFilter,
    pinnedFilter,
    setPinnedFilter,
    fallbackFilter,
    setFallbackFilter,
    filtersActive,
  } = state;

  if (!filtersActive) {
    return null;
  }

  const chips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (query.trim()) {
    chips.push({
      id: 'q',
      label: t('studio:library.filterChipSearch', { value: query.trim() }),
      onRemove: () => setQuery(''),
    });
  }
  for (const typeId of contentTypeSelection) {
    chips.push({
      id: `type-${typeId}`,
      label: t('studio:library.filterChipType', {
        value: contentTypeLabel(typeId),
      }),
      onRemove: () =>
        setContentTypeSelection(
          contentTypeSelection.filter((entry) => entry !== typeId),
        ),
    });
  }
  if (embedFilter !== 'NATIVE') {
    chips.push({
      id: 'source',
      label: t('studio:library.filterChipSource', { value: embedFilter }),
      onRemove: () => setEmbedFilter('NATIVE'),
    });
  }
  if (genreFilter) {
    chips.push({
      id: 'genre',
      label: t('studio:library.filterChipGenre', { value: genreFilter }),
      onRemove: () => setGenreFilter(''),
    });
  }
  for (const tag of tagFilters) {
    chips.push({
      id: `tag-${tag}`,
      label: t('studio:library.filterChipTag', { value: tag }),
      onRemove: () => removeTagFilter(tag),
    });
  }
  if (yearFilter) {
    chips.push({
      id: 'year',
      label: t('studio:library.filterChipYear', { value: yearFilter }),
      onRemove: () => setUploadedYearFilter(''),
    });
  } else {
    if (uploadedFrom) {
      chips.push({
        id: 'from',
        label: t('studio:library.filterChipFrom', { value: uploadedFrom }),
        onRemove: () => setUploadedFrom(''),
      });
    }
    if (uploadedTo) {
      chips.push({
        id: 'to',
        label: t('studio:library.filterChipTo', { value: uploadedTo }),
        onRemove: () => setUploadedTo(''),
      });
    }
  }
  if (bpmMin.trim()) {
    chips.push({
      id: 'bpmMin',
      label: t('studio:library.filterChipBpmMin', { value: bpmMin.trim() }),
      onRemove: () => setBpmMin(''),
    });
  }
  if (bpmMax.trim()) {
    chips.push({
      id: 'bpmMax',
      label: t('studio:library.filterChipBpmMax', { value: bpmMax.trim() }),
      onRemove: () => setBpmMax(''),
    });
  }
  if (keyFilter.trim()) {
    chips.push({
      id: 'key',
      label: t('studio:library.filterChipKey', { value: keyFilter.trim() }),
      onRemove: () => setKeyFilter(''),
    });
  }
  if (statusFilter !== 'ALL') {
    const statusLabel =
      statusFilter === 'READY'
        ? t('library.statusReady')
        : statusFilter === 'PROCESSING'
          ? t('library.statusProcessing')
          : statusFilter === 'PENDING'
            ? t('library.statusPending')
            : t('library.statusError');
    chips.push({
      id: 'status',
      label: t('studio:library.filterChipStatus', { value: statusLabel }),
      onRemove: () => setStatusFilter('ALL'),
    });
  }
  if (visibilityFilter !== 'ALL') {
    chips.push({
      id: 'visibility',
      label: t('studio:library.filterChipVisibility', {
        value:
          visibilityFilter === 'public'
            ? t('studio:library.soundsBulkPublic')
            : t('studio:library.soundsBulkPrivate'),
      }),
      onRemove: () => setVisibilityFilter('ALL'),
    });
  }
  if (pinnedFilter !== 'ALL') {
    chips.push({
      id: 'pinned',
      label: t('studio:library.filterChipPinned', {
        value:
          pinnedFilter === 'pinned'
            ? t('studio:library.pinnedOnly')
            : t('studio:library.unpinnedOnly'),
      }),
      onRemove: () => setPinnedFilter('ALL'),
    });
  }
  if (fallbackFilter !== 'ALL') {
    chips.push({
      id: 'fallback',
      label: t('studio:library.filterChipFallback', {
        value:
          fallbackFilter === 'fallback'
            ? t('studio:library.fallbackOnly')
            : t('studio:library.notFallbackOnly'),
      }),
      onRemove: () => setFallbackFilter('ALL'),
    });
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <ul
      className="mb-3 flex flex-wrap gap-2"
      aria-label={t('studio:library.activeFilters')}
    >
      {chips.map((chip) => (
        <li key={chip.id}>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            aria-pressed
            aria-label={t('studio:library.removeFilter', { label: chip.label })}
            onClick={chip.onRemove}
          >
            {chip.label}
            <XIcon size={12} aria-hidden className="ml-1.5" />
          </Button>
        </li>
      ))}
    </ul>
  );
}
