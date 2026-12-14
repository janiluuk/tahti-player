import { Link } from '@tanstack/react-router';
import { MessageCircleIcon, MicIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { MediaArtwork } from '@tahti-player/ui';

import type { PublicRadioShowEpisode } from '../api/shows';
import { PageEmpty } from './PageStates';
import { ShowEpisodeWhen } from './ShowEpisodeWhen';

function EpisodeIcon({ showType }: Pick<PublicRadioShowEpisode, 'showType'>) {
  const Icon = showType === 'TALK' ? MessageCircleIcon : MicIcon;
  return (
    <Icon
      size={16}
      className="text-foreground-secondary mt-0.5 shrink-0"
      aria-hidden
    />
  );
}

function EpisodeRow({ episode }: { episode: PublicRadioShowEpisode }) {
  const { t } = useTranslation(['web', 'radio']);
  const title =
    episode.title ??
    episode.recording?.title ??
    episode.note ??
    t('radio:radioShowEpisodeListBatch36.fallbackTitle');
  const tagline = episode.note && episode.note !== title ? episode.note : null;

  return (
    <li className="flex items-start gap-3 p-3">
      {episode.coverUrl ? (
        <MediaArtwork
          size="sm"
          src={episode.coverUrl}
          alt=""
          className="bg-surface-secondary rounded text-xs font-bold"
          placeholder="♪"
        />
      ) : (
        <EpisodeIcon showType={episode.showType} />
      )}
      <div className="min-w-0 flex-1">
        <div className="font-medium">{title}</div>
        {tagline ? (
          <div className="text-foreground-secondary text-sm">{tagline}</div>
        ) : null}
        <ShowEpisodeWhen
          episode={episode}
          className="text-foreground-secondary text-xs"
        />
        {episode.description ? (
          <p className="mt-2 text-sm whitespace-pre-wrap">
            {episode.description}
          </p>
        ) : null}
        {episode.recording ? (
          <Link
            to="/t/$id"
            params={{ id: episode.recording.soundId }}
            className="text-primary-strong mt-2 inline-block text-sm font-medium hover:underline"
          >
            {t('radio:radioShowEpisodeListText.listenToTheRecording')}
          </Link>
        ) : null}
      </div>
    </li>
  );
}

export function RadioShowEpisodeList({
  episodes,
  emptyMessage,
}: {
  episodes: PublicRadioShowEpisode[];
  emptyMessage: string;
}) {
  if (episodes.length === 0) {
    return <PageEmpty title={emptyMessage} />;
  }

  return (
    <ul className="border-border divide-border divide-y overflow-hidden rounded-lg border">
      {episodes.map((episode) => (
        <EpisodeRow key={episode.id} episode={episode} />
      ))}
    </ul>
  );
}
