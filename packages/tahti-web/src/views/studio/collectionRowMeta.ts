import type { TFunction } from '@tahti-player/i18n';

import type { StudioCollection } from '../../api/studio-types';

/** Plural tab labels for the collection type filter. Separate keys, since
 * the plural can't be built from the singular in Finnish ("Albumit", not
 * "Albumis"). */
export const COLLECTION_TAB_KEYS = {
  ALBUM: 'studio:library.collectionTabs.albums',
  EP: 'studio:library.collectionTabs.eps',
  PLAYLIST: 'studio:library.collectionTabs.playlists',
  DJ_SET_SERIES: 'studio:library.collectionTabs.djSets',
  PODCAST: 'studio:library.collectionTabs.podcasts',
  SERIES: 'studio:library.collectionTabs.showSeries',
} as const;

const VISIBILITY_KEYS = {
  PUBLIC: 'studio:library.collectionVisibility.public',
  UNLISTED: 'studio:library.collectionVisibility.unlisted',
  PRIVATE: 'studio:library.collectionVisibility.private',
  STASH: 'studio:library.collectionVisibility.stash',
} as const;

/** "/short-signals, EP, 2 items, public" under a collection row. */
export function collectionRowMeta(
  collection: StudioCollection,
  styleLabel: string,
  t: TFunction<['web', 'studio']>,
): string {
  const parts = [`/${collection.slug}`, styleLabel];
  if (collection.releaseDate) {
    parts.push(
      t('studio:library.collectionReleases', { date: collection.releaseDate }),
    );
  }
  if (collection.genres?.length) {
    parts.push(collection.genres.join(', '));
  }
  const itemCount = collection.itemCount ?? collection.items?.length;
  if (typeof itemCount === 'number') {
    parts.push(t('library.collectionItems', { count: itemCount }));
  }
  const visibility =
    collection.visibility ??
    (collection.isPublic === false ? 'PRIVATE' : 'PUBLIC');
  parts.push(t(VISIBILITY_KEYS[visibility]));
  return parts.join(', ');
}
