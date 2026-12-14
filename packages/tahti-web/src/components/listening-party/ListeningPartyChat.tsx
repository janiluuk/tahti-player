import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';

import { ChannelChatPanel } from '../ChannelChatPanel';
import { Eyebrow } from '../tahti/Eyebrow';

/** The host channel's own chat, where the artist tells the story behind
 * each track as it plays. Moderation is the channel's usual chat
 * moderation. */
export function ListeningPartyChat({
  channelSlug,
  channelName,
  slowModeSec = 0,
  hostControls,
}: {
  channelSlug: string;
  channelName: string;
  /** The party's slow mode while it is live; 0 otherwise. */
  slowModeSec?: number;
  hostControls?: ReactNode;
}) {
  const { t } = useTranslation(['web', 'community']);
  return (
    <section
      aria-label={t('community:listeningPartyChatText.partyChat')}
      className="flex flex-col gap-3"
    >
      <Eyebrow tone="green">Chat · {channelName}</Eyebrow>
      {hostControls}
      <ChannelChatPanel
        key={channelSlug}
        slug={channelSlug}
        compact
        slowModeSec={slowModeSec}
      />
    </section>
  );
}
