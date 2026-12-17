import { ArrowRightIcon } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  ImageReveal,
  StoryCard,
  StoryRow,
} from '@tahti-player/ui';

import { fetchAnnouncements } from '../../api/client';
import { isForceMock } from '../../api/mode';
import type { Announcement } from '../../api/types';
import { storyDate } from '../../lib/storyDate';
import { StoryTitleButton } from '../StoryTitleButton';
import { ListenSection } from './ListenSection';
import type { ListenSectionStatus } from './useListenSections';

/** The article view and its editor load when a post is opened, not with Listen. */
const PlatformNewsDialog = lazy(() =>
  import('../PlatformNewsDialog').then((m) => ({
    default: m.PlatformNewsDialog,
  })),
);

const NEWS_THUMBNAIL_FALLBACK = '/news-opening.svg';

/** The post's picture, or the news artwork when it has none or it fails to
 * load, the same picture the news page shows. */
function NewsThumbnail({
  imageUrl,
  openLabel,
  onOpen,
}: {
  imageUrl: string | null | undefined;
  openLabel: string;
  onOpen: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const src = !failed && imageUrl ? imageUrl : NEWS_THUMBNAIL_FALLBACK;
  return (
    <Button
      variant="plain"
      size="flexible"
      className="block h-full w-full rounded-none active:scale-100"
      aria-label={openLabel}
      onClick={onOpen}
    >
      <ImageReveal
        key={src}
        src={src}
        alt=""
        className="h-full w-full"
        imgClassName="h-full w-full object-cover"
        onError={failed ? undefined : () => setFailed(true)}
      />
    </Button>
  );
}

/** The latest Tahti news posts on Discover, linking to /news. */
export function HomeNews({ limit = 12 }: { limit?: number }) {
  const { t } = useTranslation(['web', 'listen']);
  const [selected, setSelected] = useState<Announcement | null>(null);
  const [posts, setPosts] = useState<Announcement[]>([]);
  const [status, setStatus] = useState<ListenSectionStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    void fetchAnnouncements().then(({ data, meta }) => {
      if (cancelled) {
        return;
      }
      const failed = Boolean(meta.reason) && !isForceMock();
      setPosts(failed ? [] : data);
      setStatus(failed ? 'error' : 'ready');
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const items = [...posts]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);

  return (
    <ListenSection
      data-testid="home-news"
      title={t('listen:homeNews.fromTahti')}
      badge={t('listen:homeNews.badge')}
      badgeColor="yellow"
      status={status}
      empty={items.length === 0}
      emptyTitle={t('listen:homeNews.empty')}
      onRetry={retry}
    >
      {selected ? (
        <Suspense fallback={null}>
          <PlatformNewsDialog
            key={selected.id}
            post={selected}
            onClose={() => setSelected(null)}
            onUpdated={(updated) => {
              setSelected(updated);
              setPosts((current) =>
                current.map((post) =>
                  post.id === updated.id ? updated : post,
                ),
              );
            }}
            onRemoved={(id) => {
              setSelected(null);
              setPosts((current) => current.filter((post) => post.id !== id));
            }}
          />
        </Suspense>
      ) : null}
      <StoryRow
        title={t('listen:homeNews.fromTahti')}
        data-testid="home-news"
        className="pr-1"
        actions={
          <ButtonLink
            to="/news"
            size="sm"
            variant="secondary"
            className="gap-1.5"
          >
            {t('listen:homeNews.showAllNews')}
            <ArrowRightIcon size={14} aria-hidden />
          </ButtonLink>
        }
      >
        {items.map((post, index) => (
          <StoryCard
            key={post.id}
            index={index}
            data-testid="news-story"
            media={
              <NewsThumbnail
                imageUrl={post.imageUrl}
                openLabel={t('feedStory.readTitle', { title: post.headline })}
                onOpen={() => setSelected(post)}
              />
            }
            artworkSeed={post.id}
            kind={t('feedStory.news')}
            date={storyDate(post.publishedAt)}
            dateTime={post.publishedAt}
            title={
              <StoryTitleButton onOpen={() => setSelected(post)}>
                {post.headline}
              </StoryTitleButton>
            }
            excerpt={post.summary}
            onOpen={() => setSelected(post)}
            openLabel={t('feedStory.readTitle', { title: post.headline })}
          />
        ))}
      </StoryRow>
    </ListenSection>
  );
}
