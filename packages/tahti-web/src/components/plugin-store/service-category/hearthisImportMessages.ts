import type { TFunction } from '@tahti-player/i18n';

import type { HearthisImportResult } from '../../../plugins/import-sources/types';

type ImportCounts = Pick<
  HearthisImportResult,
  'imported' | 'failed' | 'artworkFailed'
>;

export function playlistImportMessage(
  t: TFunction<['web', 'settings']>,
  result: ImportCounts,
): string {
  const items = t('settings:hearthisCardBatch34.itemCount', {
    count: result.imported,
  });
  if (result.failed > 0) {
    return t('settings:hearthisCardBatch34.importedWithFailures', {
      imported: result.imported,
      failed: result.failed,
    });
  }
  if (result.artworkFailed > 0) {
    return t('settings:hearthisCardBatch34.importedCoversFailed', {
      items,
      covers: t('settings:hearthisCardBatch34.coverCount', {
        count: result.artworkFailed,
      }),
    });
  }
  return t('settings:hearthisCardBatch34.importCompleted', { items });
}

export function collectionImportMessage(
  t: TFunction<['web', 'settings']>,
  name: string,
  result: ImportCounts,
): string {
  if (result.failed > 0) {
    return t('settings:hearthisCardBatch34.createdWithFailures', {
      name,
      imported: result.imported,
      failed: result.failed,
    });
  }
  if (result.artworkFailed > 0) {
    return t('settings:hearthisCardBatch34.createdCoversFailed', {
      name,
      imported: result.imported,
      covers: t('settings:hearthisCardBatch34.coverCount', {
        count: result.artworkFailed,
      }),
    });
  }
  return t('settings:hearthisCardBatch34.createdCompleted', {
    name,
    items: t('settings:hearthisCardBatch34.itemCount', {
      count: result.imported,
    }),
  });
}
