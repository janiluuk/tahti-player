import { useTranslation } from '@tahti-player/i18n';

import type { EmbedPlaybackProvider } from '../api/types';
import {
  EMBED_PROVIDER_HEIGHT,
  EMBED_PROVIDER_LABEL,
  embedSrcFor,
  type EmbedProvider,
} from '../lib/embedSrc';

type Props = {
  provider: EmbedPlaybackProvider;
  embedUri: string;
  title: string;
  autoplay: boolean;
  compact?: boolean;
  mountKey?: number;
};

export function EmbedSurface({
  provider,
  embedUri,
  title,
  autoplay,
  compact = false,
  mountKey = 0,
}: Props) {
  const { t } = useTranslation('web');
  const upper = provider.toUpperCase() as EmbedProvider;
  const src = embedSrcFor(upper, embedUri, { compact });
  const label = EMBED_PROVIDER_LABEL[upper];
  const height = compact ? 96 : (EMBED_PROVIDER_HEIGHT[upper] ?? 150);

  if (!src) {
    return null;
  }

  const finalSrc =
    provider === 'hearthis'
      ? src.replace('autoplay=0', `autoplay=${autoplay ? '1' : '0'}`)
      : src;

  return (
    <iframe
      key={`${provider}-${embedUri}-${mountKey}`}
      title={t('embedSurface.playerTitle', { title, provider: label })}
      src={finalSrc}
      width="100%"
      height={height}
      className="border-border block w-full rounded-lg border"
      allow="autoplay; encrypted-media"
      loading="lazy"
    />
  );
}
