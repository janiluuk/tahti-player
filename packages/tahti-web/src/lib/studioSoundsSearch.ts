export type StudioSoundsSearch = {
  contentType?: string;
  folder?: string;
  tab?: 'embeds';
  q?: string;
  genre?: string;
};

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
  };
}

/** Keeps only set filter keys so the Sounds URL stays short. */
export function studioSoundsSearchFromFilters(input: {
  contentType?: string;
  folder?: string;
  tab?: 'embeds';
  q?: string;
  genre?: string;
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
  });
}
