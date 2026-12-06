import type {
  PinnedFilter,
  StatusFilter,
  VisibilityFilter,
} from '../views/studio/sounds/studioSoundsFilters';

const STATUS_VALUES = new Set<StatusFilter>([
  'PENDING',
  'PROCESSING',
  'READY',
  'ERROR',
]);

const VISIBILITY_VALUES = new Set<VisibilityFilter>(['public', 'private']);

const PINNED_VALUES = new Set<PinnedFilter>(['pinned', 'unpinned']);

export type StudioSoundsSearch = {
  contentType?: string;
  folder?: string;
  tab?: 'embeds';
  q?: string;
  genre?: string;
  status?: StatusFilter;
  visibility?: VisibilityFilter;
  pinned?: PinnedFilter;
};

function parseStatus(value: unknown): StatusFilter | undefined {
  return typeof value === 'string' && STATUS_VALUES.has(value as StatusFilter)
    ? (value as StatusFilter)
    : undefined;
}

function parseVisibility(value: unknown): VisibilityFilter | undefined {
  return typeof value === 'string' &&
    VISIBILITY_VALUES.has(value as VisibilityFilter)
    ? (value as VisibilityFilter)
    : undefined;
}

function parsePinned(value: unknown): PinnedFilter | undefined {
  return typeof value === 'string' && PINNED_VALUES.has(value as PinnedFilter)
    ? (value as PinnedFilter)
    : undefined;
}

export function parseStudioSoundsSearch(
  search: Record<string, unknown>,
): StudioSoundsSearch {
  const q = typeof search.q === 'string' ? search.q.trim() : '';
  const genre = typeof search.genre === 'string' ? search.genre.trim() : '';
  return {
    contentType:
      typeof search.contentType === 'string' ? search.contentType : undefined,
    folder: typeof search.folder === 'string' ? search.folder : undefined,
    tab: search.tab === 'embeds' ? 'embeds' : undefined,
    q: q || undefined,
    genre: genre || undefined,
    status: parseStatus(search.status),
    visibility: parseVisibility(search.visibility),
    pinned: parsePinned(search.pinned),
  };
}

/** Keeps only set filter keys so the Sounds URL stays short. */
export function studioSoundsSearchFromFilters(input: {
  contentType?: string;
  folder?: string;
  tab?: 'embeds';
  q?: string;
  genre?: string;
  status?: StatusFilter;
  visibility?: VisibilityFilter;
  pinned?: PinnedFilter;
}): StudioSoundsSearch {
  const contentType =
    input.contentType && input.contentType !== 'ALL'
      ? input.contentType
      : undefined;
  return parseStudioSoundsSearch({
    contentType,
    folder: input.folder,
    tab: input.tab,
    q: input.q,
    genre: input.genre,
    status: input.status && input.status !== 'ALL' ? input.status : undefined,
    visibility:
      input.visibility && input.visibility !== 'ALL'
        ? input.visibility
        : undefined,
    pinned: input.pinned && input.pinned !== 'ALL' ? input.pinned : undefined,
  });
}
