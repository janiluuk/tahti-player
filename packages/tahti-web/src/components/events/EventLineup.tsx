import { Link } from '@tanstack/react-router';
import { MicIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { ExternalLink } from '@tahti-player/ui';

import type { ArtistEventLineupEntry } from '../../api/events';

/** Who plays: a Tahti artist links to their profile, anyone else to the
 * link the organiser gave, or shows as a plain name. */
export function EventLineup({
  lineup,
}: {
  lineup: ArtistEventLineupEntry[] | undefined;
}) {
  const { t } = useTranslation('web');
  if (!lineup?.length) {
    return null;
  }
  return (
    <section
      aria-labelledby="event-lineup-title"
      className="flex flex-col gap-2"
      data-testid="event-lineup"
    >
      <h2
        id="event-lineup-title"
        className="flex items-center gap-2 text-sm font-semibold"
      >
        <MicIcon size={15} aria-hidden />
        {t('events.lineup')}
      </h2>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
        {lineup.map((entry, index) => (
          <li key={`${entry.name}-${index}`}>
            {entry.username ? (
              <Link
                to="/u/$username"
                params={{ username: entry.username }}
                className="text-primary-strong font-semibold hover:underline"
              >
                {entry.name}
              </Link>
            ) : entry.url ? (
              <ExternalLink href={entry.url} className="text-primary-strong">
                {entry.name}
              </ExternalLink>
            ) : (
              <span>{entry.name}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
