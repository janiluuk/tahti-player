import { Link } from '@tanstack/react-router';
import { ArrowRightIcon, PlusIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, ButtonLink, MediaArtwork } from '@tahti-player/ui';

import type { FetchMeta } from '../../api/client';
import {
  fetchPublicListeningParties,
  type ListeningPartySummaryDto,
} from '../../api/listening-parties';
import { cn } from '../../lib/cn';
import { formatScheduleWindow } from '../../lib/scheduleTime';
import { useAuthStore } from '../../stores/authStore';
import { ListeningPartyList } from '../listening-party/ListeningPartyList';
import { PageEmpty, PageError, PageLoading } from '../PageStates';
import { STRIPED_LIST, STRIPED_ROW } from './listStripes';

const MAX_WIDGET_PARTIES = 3;

function apiReason(meta: FetchMeta): string | null {
  return meta.source === 'api' && meta.reason ? meta.reason : null;
}

function usePublicParties(limit: number, reloadKey = 0) {
  const [parties, setParties] = useState<ListeningPartySummaryDto[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setParties(null);
    void fetchPublicListeningParties(limit).then((result) => {
      if (!cancelled) {
        setParties(result.data);
        setError(apiReason(result.meta));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [limit, reloadKey]);
  return { parties, error };
}

export function DiscoverPartiesPanel() {
  const { t } = useTranslation(['web', 'discover']);
  const user = useAuthStore((state) => state.user);
  const [reloadKey, setReloadKey] = useState(0);
  const { parties, error } = usePublicParties(50, reloadKey);

  return (
    <div className="flex flex-col gap-4" data-testid="discover-parties">
      {user?.channel ? (
        <header className="flex flex-wrap items-center gap-2">
          <ButtonLink
            to="/studio/listening-parties/new"
            size="sm"
            className="gap-1.5"
          >
            <PlusIcon size={15} aria-hidden />
            {t('discover:discoverParties.startParty')}
          </ButtonLink>
        </header>
      ) : null}
      {parties === null ? (
        <PageLoading label={t('discover:discoverParties.loading')} />
      ) : error && parties.length === 0 ? (
        <PageError
          title={t('discover:discoverParties.loadFailed')}
          description={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : parties.length === 0 ? (
        <PageEmpty
          title={t('discover:discoverParties.emptyTitle')}
          description={t('discover:discoverParties.emptyDescription')}
        />
      ) : (
        <ListeningPartyList parties={parties} />
      )}
    </div>
  );
}

function PartyWidgetRow({ party }: { party: ListeningPartySummaryDto }) {
  const { t } = useTranslation(['web', 'discover']);
  const live = party.state === 'LIVE';
  return (
    <Link
      to="/party/$id"
      params={{ id: party.id }}
      aria-label={t('discover:discoverParties.openNamed', {
        title: party.release.title,
      })}
      data-testid="listening-party-row"
      className={cn('flex items-center gap-3 p-2', STRIPED_ROW)}
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded">
        <MediaArtwork
          src={party.release.artworkUrl ?? undefined}
          alt=""
          seed={party.release.id}
          size="fill"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{party.release.title}</p>
        <p className="text-foreground-secondary truncate text-xs">
          {party.channel.name}
        </p>
        {live ? (
          <span className="text-foreground flex items-center gap-1.5 text-xs font-medium">
            <Badge variant="dot" color="red" animated aria-hidden />
            {t('listeningPartyHeroMore.liveNow')}
          </span>
        ) : (
          <time
            dateTime={party.startAt}
            className="text-foreground-secondary block truncate text-xs"
          >
            {formatScheduleWindow(party.startAt)}
          </time>
        )}
      </div>
    </Link>
  );
}

export function DiscoverPartiesRow() {
  const { t } = useTranslation(['web', 'discover']);
  const { parties } = usePublicParties(MAX_WIDGET_PARTIES);
  if (!parties || parties.length === 0) {
    return null;
  }
  // Same tile shell as WidgetCard: it sits in the Discover widget masonry.
  return (
    <section
      className="border-border bg-background-secondary shadow-float flex flex-col gap-2 rounded-md border-(length:--border-width) p-3 sm:gap-3 sm:p-4"
      data-testid="discover-parties-widget"
    >
      <header className="flex items-start justify-between gap-2">
        <h2 className="text-foreground line-clamp-2 min-w-0 text-lg leading-tight font-bold break-words">
          {t('discover:discoverParties.rowTitle')}
        </h2>
        <ButtonLink
          to="/discover"
          search={{ tab: 'parties' }}
          size="sm"
          variant="text"
          className="shrink-0 gap-1.5"
        >
          {t('discover:discoverParties.seeAll')}
          <ArrowRightIcon size={14} aria-hidden />
        </ButtonLink>
      </header>
      <div className={STRIPED_LIST} data-testid="discover-parties-row">
        {parties.map((party) => (
          <PartyWidgetRow key={party.id} party={party} />
        ))}
      </div>
    </section>
  );
}
