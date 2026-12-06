import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Card,
  CardGrid,
  FilterBar,
  MediaArtwork,
} from '@tahti-player/ui';

import { fetchPublicGroups, type ArtistGroupSummary } from '../api/groups';
import { DIRECTORY_CARD_GRID } from '../lib/directoryCardGrid';
import { groupMembersLabel, groupSoundsLabel } from '../lib/groupPeople';
import { PageEmpty, PageError, PageLoading } from './PageStates';

export function GroupsDirectory() {
  const { t } = useTranslation(['web', 'discover']);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState<ArtistGroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      void fetchPublicGroups({ q: query.trim() || undefined, limit: 50 }).then(
        ({ data, meta }) => {
          if (cancelled) {
            return;
          }
          setGroups(data.items);
          setError(meta.source === 'api' ? (meta.reason ?? null) : null);
          setLoading(false);
        },
      );
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, attempt]);

  const renderList = () => {
    if (loading) {
      return <PageLoading label={t('groupsDirectory.loading')} />;
    }
    if (error && groups.length === 0) {
      return (
        <PageError
          title={t('groupsDirectory.loadError')}
          description={error}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      );
    }
    if (groups.length === 0) {
      return (
        <PageEmpty
          title={
            query.trim()
              ? t('groupsDirectory.searchEmpty')
              : t('groupsDirectory.emptyTitle')
          }
          description={t('groupsDirectory.directoryEmptyDescription')}
        />
      );
    }
    return (
      <CardGrid className={DIRECTORY_CARD_GRID} data-testid="groups-directory">
        {groups.map((group) => (
          <Card
            key={group.id}
            surface="neutral"
            titleLines={2}
            image={
              <MediaArtwork
                src={group.coverUrl ?? undefined}
                thumbSrc={group.coverThumbUrl}
                alt=""
                seed={group.slug}
                size="fill"
                onArtworkClick={() =>
                  void navigate({
                    to: '/groups/$slug',
                    params: { slug: group.slug },
                  })
                }
              />
            }
            artworkOverlay={
              group.joinPolicy === 'REQUEST' ? (
                <Badge variant="pill" color="secondary">
                  {t('groupsDirectory.joinRequest')}
                </Badge>
              ) : undefined
            }
            title={
              <Link
                to="/groups/$slug"
                params={{ slug: group.slug }}
                className="hover:underline"
              >
                {group.name}
              </Link>
            }
            subtitle={`${groupMembersLabel(group.memberCount, t)} · ${groupSoundsLabel(group.itemCount, t)}`}
          />
        ))}
      </CardGrid>
    );
  };

  return (
    <div className="flex flex-col gap-4" data-testid="discover-groups">
      <div className="border-border bg-background-secondary/40 flex flex-col gap-3 rounded-xl border p-3 sm:p-4">
        <FilterBar
          data-testid="groups-directory-search"
          searchValue={query}
          onSearchChange={setQuery}
          searchFieldLabel={t('groupsDirectory.searchLabel')}
          searchPlaceholder={t('discover:discover.groupsSearchPlaceholder')}
        />
      </div>
      {renderList()}
    </div>
  );
}
