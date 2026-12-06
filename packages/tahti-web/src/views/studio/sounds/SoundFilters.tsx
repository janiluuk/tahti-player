import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  ChevronDownIcon,
  FilterIcon,
  XIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import {
  badgeVariants,
  Button,
  cn,
  FilterBar,
  Input,
  Select,
  SortMenuButton,
  Tooltip,
} from '@tahti-player/ui';

import {
  trackViewOptions,
  TrackViewPicker,
} from '../../../components/TrackViewPicker';
import {
  contentTypeBadgeColor,
  type ContentTypeId,
} from '../../../content/contentTypes';
import { useTrackListViewStore } from '../../../stores/trackListViewStore';
import {
  contentTypeFilters,
  sortFields,
  type ContentTypeFilter,
  type FallbackFilter,
  type PinnedFilter,
  type SortField,
  type StatusFilter,
  type VisibilityFilter,
} from './studioSoundsFilters';
import type { StudioSoundsState } from './useStudioSoundsState';

function typePillClass(id: ContentTypeFilter, selected: boolean): string {
  const color =
    id === 'ALL' ? 'secondary' : contentTypeBadgeColor(id as ContentTypeId);
  return cn(
    badgeVariants({ variant: 'pill', color }),
    'cursor-pointer transition-[box-shadow,opacity]',
    selected
      ? 'ring-foreground/35 ring-offset-background ring-2 ring-offset-1'
      : 'opacity-80 hover:opacity-100',
  );
}

export function SoundFilters({ state }: { state: StudioSoundsState }) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    query,
    setQuery,
    filtersOpen,
    setFiltersOpen,
    clearFilters,
    filtersActive,
    pinnedCount,
    contentTypeFilter,
    setContentTypeFilter,
    sortField,
    setSortField,
    sortDescending,
    setSortDescending,
    uploadedFrom,
    setUploadedFrom,
    uploadedTo,
    setUploadedTo,
    genreFilter,
    setGenreFilter,
    tagFilters,
    addTagFilter,
    bpmMin,
    setBpmMin,
    bpmMax,
    setBpmMax,
    keyFilter,
    setKeyFilter,
    yearFilter,
    setUploadedYearFilter,
    clearYearLabel,
    statusFilter,
    setStatusFilter,
    visibilityFilter,
    setVisibilityFilter,
    pinnedFilter,
    setPinnedFilter,
    fallbackFilter,
    setFallbackFilter,
    facets,
  } = state;
  const storedView = useTrackListViewStore((store) => store.view);
  const setView = useTrackListViewStore((store) => store.setView);
  const view =
    storedView === null || storedView === 'grid' ? 'comfortable' : storedView;
  const sortLabel = sortDescending
    ? t('studio:library.sortDescending')
    : t('studio:library.sortAscending');
  const leaveAll = t('studio:library.allFilter');
  const filtersModified =
    Boolean(genreFilter) ||
    tagFilters.length > 0 ||
    Boolean(uploadedFrom) ||
    Boolean(uploadedTo) ||
    Boolean(yearFilter) ||
    Boolean(bpmMin.trim()) ||
    Boolean(bpmMax.trim()) ||
    Boolean(keyFilter.trim()) ||
    statusFilter !== 'ALL' ||
    visibilityFilter !== 'ALL' ||
    pinnedFilter !== 'ALL' ||
    fallbackFilter !== 'ALL';
  const queryActive = Boolean(query.trim());
  const facetCount = (
    field: keyof typeof facets,
    value: string,
  ): number | undefined =>
    facets[field].find((facet) => facet.value === value)?.count;
  const withCount = (label: string, count: number | undefined) =>
    count == null
      ? label
      : t('studio:library.facetOption', { value: label, count });

  return (
    <>
      <div
        className="tahti-hide-scrollbar mb-3 flex w-fit max-w-full flex-wrap gap-1.5 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[&>*]:shrink-0"
        role="radiogroup"
        aria-label={t('studio:library.typeFilter')}
        data-testid="sound-type-tabs"
      >
        {contentTypeFilters(t).map((filterOption) => {
          const selected = contentTypeFilter === filterOption.id;
          const label =
            filterOption.id === 'ALL'
              ? t('studio:library.allTypesTab')
              : withCount(
                  filterOption.label,
                  facetCount('contentType', filterOption.id),
                );
          return (
            <button
              key={filterOption.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={typePillClass(filterOption.id, selected)}
              onClick={() => setContentTypeFilter(filterOption.id)}
            >
              {label}
            </button>
          );
        })}
      </div>
      <FilterBar
        className="mb-4"
        searchValue={query}
        onSearchChange={setQuery}
        searchLabel={t('studio:library.searchSounds')}
        searchPlaceholder={t('studio:library.searchPlaceholder')}
        searchClassName="max-w-md"
        searchEndAddon={
          queryActive ? (
            <Button
              variant="plain"
              size="flexible"
              className="justify-center"
              aria-label={t('studio:library.clearSearch')}
              onClick={() => setQuery('')}
            >
              <XIcon size={14} aria-hidden />
            </Button>
          ) : undefined
        }
        searchEndAddonActive={queryActive}
      >
        {filtersActive ? (
          <Button
            type="button"
            size="sm"
            variant="text"
            aria-label={t('studio:library.clearFilters')}
            onClick={clearFilters}
          >
            {t('studio:library.clearFilters')}
          </Button>
        ) : null}
        <Tooltip
          content={
            filtersOpen
              ? t('studio:library.collapseFilters')
              : t('studio:library.expandFilters')
          }
          side="top"
        >
          <Button
            type="button"
            size="icon-sm"
            variant={filtersModified ? 'secondary' : 'text'}
            aria-expanded={filtersOpen}
            aria-pressed={filtersModified || undefined}
            aria-label={
              filtersOpen
                ? t('studio:library.collapseFilters')
                : t('studio:library.expandFilters')
            }
            onClick={() => setFiltersOpen((current) => !current)}
          >
            <FilterIcon size={15} aria-hidden />
            <ChevronDownIcon
              size={13}
              aria-hidden
              className={filtersOpen ? 'rotate-180' : ''}
            />
          </Button>
        </Tooltip>
        <div
          className="flex shrink-0 items-center gap-2"
          data-testid="sound-sort-size"
        >
          <SortMenuButton
            label={t('studio:library.sortBy')}
            value={sortField}
            onChange={(value) => setSortField(value as SortField)}
            options={sortFields(t).map((sortOption) => ({
              id: sortOption.id,
              label: t('studio:library.sortByField', {
                field: sortOption.label.toLowerCase(),
              }),
            }))}
          />
          <Tooltip content={sortLabel} side="top">
            <Button
              type="button"
              size="icon-sm"
              variant="secondary"
              aria-label={t('studio:library.sortOrder', { order: sortLabel })}
              onClick={() => setSortDescending((current) => !current)}
            >
              {sortDescending ? (
                <ArrowDownWideNarrowIcon size={15} aria-hidden />
              ) : (
                <ArrowUpNarrowWideIcon size={15} aria-hidden />
              )}
            </Button>
          </Tooltip>
          <TrackViewPicker
            options={trackViewOptions({ allowList: true })}
            value={view}
            onChange={setView}
          />
        </div>
        <span className="text-foreground-secondary text-xs">
          {t('studio:library.pinnedCount', { count: pinnedCount })}
        </span>
      </FilterBar>
      {filtersOpen && (
        <div className="border-border mb-4 flex flex-wrap items-end gap-3 border-b pb-4">
          <Select
            label={t('studio:library.genreFilter')}
            value={genreFilter || 'ALL'}
            onValueChange={(value) =>
              setGenreFilter(value === 'ALL' ? '' : value)
            }
            options={[
              { id: 'ALL', label: t('studio:library.allGenres') },
              ...facets.genre.map((facet) => ({
                id: facet.value,
                label: t('studio:library.facetOption', {
                  value: facet.value,
                  count: facet.count,
                }),
              })),
            ]}
            className="min-w-40"
          />
          <Select
            label={t('studio:library.tagFilter')}
            value="ALL"
            onValueChange={(value) => {
              if (value !== 'ALL') {
                addTagFilter(value);
              }
            }}
            options={[
              {
                id: 'ALL',
                label:
                  tagFilters.length > 0
                    ? t('studio:library.addTagFilter')
                    : t('studio:library.allTags'),
              },
              ...facets.tag
                .filter((facet) => !tagFilters.includes(facet.value))
                .map((facet) => ({
                  id: facet.value,
                  label: t('studio:library.facetOption', {
                    value: facet.value,
                    count: facet.count,
                  }),
                })),
            ]}
            className="min-w-40"
          />
          <Select
            label={t('studio:library.yearFilter')}
            value={yearFilter || 'ALL'}
            onValueChange={(value) =>
              setUploadedYearFilter(value === 'ALL' ? '' : value)
            }
            options={[
              { id: 'ALL', label: t('studio:library.allYears') },
              ...facets.uploadedYear.map((facet) => ({
                id: facet.value,
                label: t('studio:library.facetOption', {
                  value: facet.value,
                  count: facet.count,
                }),
              })),
            ]}
            className="min-w-36"
          />
          <Select
            label={t('studio:library.statusFilter')}
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            options={[
              { id: 'ALL', label: leaveAll },
              {
                id: 'READY',
                label: withCount(
                  t('library.statusReady'),
                  facetCount('status', 'READY'),
                ),
              },
              {
                id: 'PROCESSING',
                label: withCount(
                  t('library.statusProcessing'),
                  facetCount('status', 'PROCESSING'),
                ),
              },
              {
                id: 'PENDING',
                label: withCount(
                  t('library.statusPending'),
                  facetCount('status', 'PENDING'),
                ),
              },
              {
                id: 'ERROR',
                label: withCount(
                  t('library.statusError'),
                  facetCount('status', 'ERROR'),
                ),
              },
            ]}
            className="min-w-36"
          />
          <Select
            label={t('studio:library.visibilityFilter')}
            value={visibilityFilter}
            onValueChange={(value) =>
              setVisibilityFilter(value as VisibilityFilter)
            }
            options={[
              { id: 'ALL', label: leaveAll },
              { id: 'public', label: t('studio:library.soundsBulkPublic') },
              { id: 'private', label: t('studio:library.soundsBulkPrivate') },
            ]}
            className="min-w-36"
          />
          <Select
            label={t('studio:library.pinnedFilter')}
            value={pinnedFilter}
            onValueChange={(value) => setPinnedFilter(value as PinnedFilter)}
            options={[
              { id: 'ALL', label: leaveAll },
              { id: 'pinned', label: t('studio:library.pinnedOnly') },
              { id: 'unpinned', label: t('studio:library.unpinnedOnly') },
            ]}
            className="min-w-36"
          />
          <Select
            label={t('studio:library.fallbackFilter')}
            value={fallbackFilter}
            onValueChange={(value) =>
              setFallbackFilter(value as FallbackFilter)
            }
            options={[
              { id: 'ALL', label: leaveAll },
              { id: 'fallback', label: t('studio:library.fallbackOnly') },
              {
                id: 'not-fallback',
                label: t('studio:library.notFallbackOnly'),
              },
            ]}
            className="min-w-40"
          />
          <Input
            type="number"
            inputMode="numeric"
            min={40}
            max={300}
            label={t('studio:library.bpmMin')}
            value={bpmMin}
            onChange={(event) => setBpmMin(event.target.value)}
            className="min-w-24"
          />
          <Input
            type="number"
            inputMode="numeric"
            min={40}
            max={300}
            label={t('studio:library.bpmMax')}
            value={bpmMax}
            onChange={(event) => setBpmMax(event.target.value)}
            className="min-w-24"
          />
          {facets.musicalKey.length > 0 ? (
            <Select
              label={t('studio:library.keyFilter')}
              value={keyFilter || 'ALL'}
              onValueChange={(value) =>
                setKeyFilter(value === 'ALL' ? '' : value)
              }
              options={[
                { id: 'ALL', label: leaveAll },
                ...facets.musicalKey.map((facet) => ({
                  id: facet.value,
                  label: t('studio:library.facetOption', {
                    value: facet.value,
                    count: facet.count,
                  }),
                })),
              ]}
              className="min-w-28"
            />
          ) : (
            <Input
              type="text"
              label={t('studio:library.keyFilter')}
              value={keyFilter}
              onChange={(event) => setKeyFilter(event.target.value)}
              placeholder={t('studio:library.keyFilterPlaceholder')}
              className="min-w-28"
            />
          )}
          <Input
            type="date"
            label={t('studio:library.uploadedFrom')}
            value={uploadedFrom}
            onChange={(event) => {
              setUploadedFrom(event.target.value);
              clearYearLabel();
            }}
            className="min-w-36"
          />
          <Input
            type="date"
            label={t('studio:library.uploadedTo')}
            value={uploadedTo}
            onChange={(event) => {
              setUploadedTo(event.target.value);
              clearYearLabel();
            }}
            className="min-w-36"
          />
        </div>
      )}
    </>
  );
}
