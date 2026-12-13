import { Link } from '@tanstack/react-router';
import { Repeat2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { MediaArtwork } from '@tahti-player/ui';

import { fetchUserReposts, type RepostedTrack } from '../../api/user-reposts';
import { placeholderArtworkUrl } from '../../lib/placeholderArt';
import { PageError } from '../PageStates';
import { Eyebrow } from '../tahti/Eyebrow';

export function ArtistReposts({ username }: { username: string }) {
  const { t } = useTranslation(['web', 'channel']);
  const [items, setItems] = useState<RepostedTrack[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    void fetchUserReposts(username).then((result) => {
      if (!cancelled) {
        setLoadError(
          result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
        );
        setItems(result.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [username, reloadKey]);

  if (loadError) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadReposts')}
        description={loadError}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      className="flex flex-col gap-3"
      aria-label={t('channel:artistRepostsText.reposts')}
    >
      <Eyebrow>
        <span className="inline-flex items-center gap-1.5">
          <Repeat2Icon size={13} aria-hidden />
          {t('channel:artistRepostsText.reposts')}
        </span>
      </Eyebrow>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 text-sm">
            <MediaArtwork
              size="thumb"
              src={item.bannerUrl ?? placeholderArtworkUrl(item.id)}
              alt=""
            />
            <div className="min-w-0 flex-1">
              <Link
                to="/t/$id"
                params={{ id: item.id }}
                className="block truncate font-medium hover:underline"
              >
                {item.title}
              </Link>
              <Link
                to="/u/$username"
                params={{ username: item.artistUsername }}
                className="text-foreground-secondary block truncate text-xs hover:underline"
              >
                {item.artistDisplayName}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
