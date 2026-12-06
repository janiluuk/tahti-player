import type { TFunction } from '@tahti-player/i18n';

import type { StudioSound } from '../../../api/studio-types';
import { EMBED_PROVIDER_LABEL, embedSrcFor } from '../../../lib/embedSrc';
import { isPinned } from '../../../lib/pinnedTracks';

export function soundStatusExtras(
  item: StudioSound,
  t: TFunction<['web', 'studio']>,
): string {
  const parts: string[] = [];
  if (isPinned(item)) {
    parts.push(t('studio:library.soundPinned'));
  }
  if (item.downloadsEnabled === false) {
    parts.push(t('studio:library.soundDownloadsOff'));
  }
  const embedSrc =
    item.embedProvider && item.embedUri
      ? embedSrcFor(item.embedProvider, item.embedUri)
      : null;
  if (embedSrc && item.embedProvider) {
    parts.push(
      t('studio:library.soundVia', {
        provider: EMBED_PROVIDER_LABEL[item.embedProvider],
      }),
    );
  }
  return parts.join('');
}
