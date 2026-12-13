import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ExternalLink } from '@tahti-player/ui';

import type { PinnedAnnouncement } from '../../api/announcements';
import {
  fetchArtistNewsFeed,
  type ArtistNewsItem,
} from '../../api/artist-news';
import { ListingDate } from '../ListingDate';
import { PageError } from '../PageStates';
import { Eyebrow } from '../tahti/Eyebrow';

export function ArtistNews({
  news,
  username,
}: {
  news: PinnedAnnouncement[];
  username: string;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const [feed, setFeed] = useState<ArtistNewsItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    void fetchArtistNewsFeed(username).then((result) => {
      if (!cancelled) {
        setLoadError(
          result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
        );
        setFeed(result.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [username, reloadKey]);

  if (loadError && news.length === 0 && feed.length === 0) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadNews')}
        description={loadError}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (news.length === 0 && feed.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <Eyebrow>{t('channel:artistNewsText.news')}</Eyebrow>
      <ul className="border-border divide-border divide-y overflow-hidden rounded-xl border">
        {news.map((item) => (
          <li key={item.id} className="p-3 text-sm">
            {item.body}
          </li>
        ))}
        {feed.map((item) => (
          <li
            key={item.link}
            className="flex flex-wrap items-baseline justify-between gap-2 p-3 text-sm"
          >
            <ExternalLink href={item.link}>{item.title}</ExternalLink>
            {item.pubDate ? (
              <ListingDate
                value={item.pubDate}
                className="text-foreground-secondary text-xs"
              />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
