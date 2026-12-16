import { useState, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Card, CardGrid, cn } from '@tahti-player/ui';

import { usePhoneViewport } from '../hooks/usePhoneViewport';
import { resolveTrackListView } from '../lib/trackListViewResolve';
import { webT } from '../lib/webT';
import {
  useTrackListViewStore,
  type TrackListView,
} from '../stores/trackListViewStore';
import {
  AmbientTrackRow,
  type AmbientTrackRowDensity,
  type AmbientTrackRowProps,
} from './AmbientTrackRow';
import { PageEmpty } from './PageStates';
import { trackViewOptions, TrackViewPicker } from './TrackViewPicker';

/** A row density, `list` (a plain data table) or `grid` (cover cards). */
export type AmbientTrackListView = TrackListView;

export type AmbientTrackListItem = Omit<
  AmbientTrackRowProps,
  'density' | 'className'
> & {
  id: string;
};

export type AmbientTrackListProps = {
  items: AmbientTrackListItem[];
  /** Controlled density — omit to self-manage (+ persist). */
  density?: AmbientTrackRowDensity;
  defaultDensity?: AmbientTrackRowDensity;
  onDensityChange?: (density: AmbientTrackRowDensity) => void;
  /** Share the remembered view with other track lists (default true when
   * uncontrolled). */
  persistDensity?: boolean;
  emptyMessage?: string;
  /** The page already prints the count (e.g. in a stats line above). */
  hideCount?: boolean;
  /** Leads the toolbar row, e.g. a filter box. With it the toolbar stays
   * up when `items` is empty, so the filter can be cleared. */
  toolbarStart?: ReactNode;
  /** Extra controls before the size picker, e.g. a sort dropdown. */
  toolbarEnd?: ReactNode;
  /** The page renders the size picker elsewhere (bound to the same store). */
  hideViewPicker?: boolean;
  /** Offers a List option in the switcher; renders this in place of the rows. */
  renderList?: () => ReactNode;
  /** Offers a Grid option: cover cards with play, no waveform. */
  allowGrid?: boolean;
  /** Starting view for this list only (not shared with other lists). */
  initialView?: AmbientTrackListView;
  /** Section title in place of the track count, with no panel around the
   * list, so it lines up with the `CardsRow` sections beside it. */
  heading?: ReactNode;
  /** Opaque panel colour, e.g. `bg-background-secondary` on pages that
   * paint their own colours behind the list. */
  surfaceClassName?: string;
  /** Phones drop the panel (border, padding and surface) so the rows sit
   * straight on the page and use its full width; pass `false` to keep it.
   * The surface class goes with it rather than being overridden, because
   * the channel colour scheme keys the theme's text colours off that class. */
  flushOnPhone?: boolean;
  className?: string;
};

export function AmbientTrackList({
  items,
  density: densityProp,
  defaultDensity = 'comfortable',
  onDensityChange,
  persistDensity,
  emptyMessage: emptyMessageProp,
  hideCount = false,
  toolbarStart,
  toolbarEnd,
  hideViewPicker = false,
  renderList,
  allowGrid = false,
  initialView,
  heading,
  surfaceClassName,
  flushOnPhone = true,
  className,
}: AmbientTrackListProps) {
  const { t } = useTranslation('web');
  const emptyMessage = emptyMessageProp ?? t('library.noTracksYet');
  const controlled = densityProp !== undefined;
  // A list with its own starting view keeps its own choice instead of the
  // view shared by every other list.
  const shouldPersist = initialView ? false : (persistDensity ?? !controlled);
  const storedView = useTrackListViewStore((state) => state.view);
  const storeView = useTrackListViewStore((state) => state.setView);
  const [picked, setPicked] = useState<AmbientTrackListView | null>(null);
  const isPhone = usePhoneViewport();
  const view: AmbientTrackListView = resolveTrackListView({
    controlledView: controlled ? densityProp : undefined,
    persist: shouldPersist,
    storedView,
    pickedView: picked,
    initialView,
    defaultDensity,
    isPhone,
    hasList: Boolean(renderList),
  });
  const flush = Boolean(heading) || (flushOnPhone && isPhone);
  const showList = view === 'list' && Boolean(renderList);
  const showGrid = view === 'grid' && allowGrid;
  const density: AmbientTrackRowDensity =
    view === 'list' || view === 'grid' ? defaultDensity : view;
  const activeView: AmbientTrackListView = showList
    ? 'list'
    : showGrid
      ? 'grid'
      : density;
  const showCount = !heading && !showList && !hideCount;
  const showToolbar =
    Boolean(heading) ||
    Boolean(toolbarStart) ||
    showCount ||
    Boolean(toolbarEnd) ||
    !hideViewPicker;
  const options = trackViewOptions({
    allowGrid,
    allowList: Boolean(renderList),
  });

  const setView = (next: AmbientTrackListView) => {
    if (!controlled) {
      if (shouldPersist) {
        storeView(next);
      } else {
        setPicked(next);
      }
    }
    if (next !== 'list' && next !== 'grid') {
      onDensityChange?.(next);
    }
  };

  if (items.length === 0 && !toolbarStart) {
    return (
      <PageEmpty
        title={emptyMessage}
        className={className}
        data-testid="ambient-track-list"
      />
    );
  }

  return (
    <section
      className={cn(
        'flex w-full min-w-0 flex-col',
        heading
          ? 'gap-3'
          : flush
            ? 'gap-2'
            : cn(
                'border-border/40 gap-2 rounded-[var(--radius-card)] border p-2 sm:p-3',
                surfaceClassName ?? 'bg-background-secondary/40',
              ),
        className,
      )}
      data-testid="ambient-track-list"
      data-density={activeView}
      data-flush={flush && !heading ? '' : undefined}
    >
      {showToolbar ? (
        <div
          className={cn(
            'flex items-center gap-2',
            heading ? 'min-h-10' : 'px-1',
            toolbarStart && !heading ? 'flex-nowrap' : 'flex-wrap',
          )}
          data-testid="ambient-track-list-toolbar"
        >
          {heading ? (
            <h2
              className={cn(
                'text-foreground text-lg font-bold',
                toolbarStart ? 'shrink-0' : 'me-auto',
              )}
            >
              {heading}
            </h2>
          ) : null}
          {/* Under a heading the search wraps to its own row on phones and
            sits, short and set apart, between the heading and sort/size
            from `sm` up. */}
          {toolbarStart ? (
            <div
              className={cn(
                'min-w-0 flex-1',
                heading &&
                  'order-last basis-full sm:order-none sm:ms-6 sm:max-w-60 sm:basis-0',
              )}
            >
              {toolbarStart}
            </div>
          ) : null}
          {/* The list view is a table that prints its own count. */}
          {showCount ? (
            <span
              className={cn(
                'text-foreground-secondary shrink-0 text-xs font-semibold tabular-nums',
                toolbarStart ? 'hidden sm:inline' : 'me-auto',
              )}
              data-testid="ambient-track-list-count"
            >
              {t('ambientTrackList.trackCount', { count: items.length })}
            </span>
          ) : null}
          {toolbarEnd || !hideViewPicker ? (
            <div
              className="ms-auto flex shrink-0 items-center gap-2"
              data-testid="ambient-track-list-sort-size"
            >
              {toolbarEnd}
              {hideViewPicker ? null : (
                <TrackViewPicker
                  options={options}
                  value={activeView}
                  onChange={setView}
                />
              )}
            </div>
          ) : null}
        </div>
      ) : null}
      {items.length === 0 ? (
        <p className="text-foreground-secondary px-1 py-6 text-center text-sm">
          {emptyMessage}
        </p>
      ) : null}
      {items.length === 0 ? null : showList && renderList ? (
        renderList()
      ) : showGrid ? (
        <CardGrid data-testid="ambient-track-grid">
          {items.map((item) => (
            <div key={item.id} onContextMenu={item.onContextMenu}>
              <Card
                src={item.coverUrl ?? undefined}
                title={item.titleNode ?? item.title}
                subtitle={item.artist || undefined}
                surface="neutral"
                onPlay={item.onPlay}
                onQueue={item.onQueue}
                isPlaying={item.isPlaying}
                isCurrent={item.isCurrent}
                playLabel={webT()('a11yNamed.play', { name: item.title })}
                pauseLabel={webT()('a11yNamed.pause', { name: item.title })}
                queueLabel={webT()('a11yNamed.queue', { name: item.title })}
              />
            </div>
          ))}
        </CardGrid>
      ) : (
        <ul className="flex flex-col gap-1 sm:gap-2">
          {items.map((item) => {
            const { id, ...row } = item;
            return (
              <li key={id} className="min-w-0 list-none">
                <AmbientTrackRow {...row} density={density} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
