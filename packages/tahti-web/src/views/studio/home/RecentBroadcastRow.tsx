import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink, MediaArtwork } from '@tahti-player/ui';

import { type RecentBroadcast } from '../../../api/broadcast';
import { ListingDate } from '../../../components/ListingDate';
import { relativeDate } from '../../../lib/relativeDate';
import { formatBroadcastDuration } from './home-helpers';

export function RecentBroadcastRow({
  broadcast,
}: {
  broadcast: RecentBroadcast;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const title =
    broadcast.title ||
    broadcast.soundTitle ||
    t('studio:recentBroadcastRow.broadcastWhen', {
      when: relativeDate(broadcast.startedAt),
    });
  const published = broadcast.soundStatus === 'READY';

  return (
    <li className="border-border flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-b-0">
      <MediaArtwork
        alt=""
        seed={broadcast.soundId ?? broadcast.id}
        size="sm"
        className="size-9 shrink-0 rounded-lg"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{title}</p>
        <p className="text-foreground-secondary text-xs break-words">
          <ListingDate value={broadcast.startedAt} />
          {broadcast.durationSec
            ? ` · ${formatBroadcastDuration(broadcast.durationSec)}`
            : ''}
          {broadcast.source
            ? ` · ${broadcast.source.toLowerCase().replace('_', ' ')}`
            : ''}
        </p>
      </div>
      <span
        className={`text-xs font-medium ${
          published ? 'text-accent-green-strong' : 'text-foreground-secondary'
        }`}
      >
        {published
          ? t('studio:recentBroadcastRow.published')
          : t('studio:recentBroadcastRow.recorded')}
      </span>
      <ButtonLink
        to={broadcast.soundId ? '/studio/sounds/$id' : '/studio/recordings'}
        params={broadcast.soundId ? { id: broadcast.soundId } : undefined}
        size="sm"
        variant="secondary"
      >
        {broadcast.soundId
          ? t('studio:recentBroadcastRow.open')
          : t('studio:recentBroadcastRow.publish')}
      </ButtonLink>
    </li>
  );
}
