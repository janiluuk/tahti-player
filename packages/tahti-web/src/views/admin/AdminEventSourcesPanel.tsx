import {
  CalendarIcon,
  HashIcon,
  LandmarkIcon,
  MessagesSquareIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge } from '@tahti-player/ui';

import {
  fetchAdminEventSources,
  type AdminEventSourceKind,
} from '../../api/admin/admin-event-sources';
import { ImportCityEventsButton } from '../../components/discover/ImportCityEventsButton';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';

const KIND_ICON: Record<AdminEventSourceKind, typeof CalendarIcon> = {
  directory: LandmarkIcon,
  'discord-server': MessagesSquareIcon,
  'discord-channel': HashIcon,
  calendar: CalendarIcon,
};

/** Board: every event import source with what it brought in. */
export function AdminEventSourcesPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const { data, loading, error, retry } = useSnapshotFetch(
    'admin-event-sources',
    async () => apiResult(await fetchAdminEventSources()),
  );
  const sources = data ?? [];

  return (
    <StudioPanel
      title={t('admin:adminEventSources.title')}
      description={t('admin:adminEventSources.description')}
      action={<ImportCityEventsButton />}
    >
      {loading ? (
        <PageLoading label={t('admin:adminEventSources.loading')} />
      ) : error && sources.length === 0 ? (
        <PageError
          title={t('admin:adminEventSources.couldNotLoad')}
          description={error}
          onRetry={retry}
        />
      ) : sources.length === 0 ? (
        <PageEmpty title={t('admin:adminEventSources.none')} />
      ) : (
        <ul
          className="divide-border divide-y"
          data-testid="admin-event-sources"
        >
          {sources.map((source) => {
            const Icon = KIND_ICON[source.kind];
            return (
              <li
                key={`${source.kind}:${source.id}`}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Icon size={17} className="text-primary-strong" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {source.label}
                    {source.configured ? null : (
                      <Badge variant="pill" color="secondary">
                        {t('admin:adminEventSources.removed')}
                      </Badge>
                    )}
                  </p>
                  <p className="text-foreground-secondary text-xs">
                    {t(`admin:adminEventSources.kind.${source.kind}`)} ·{' '}
                    {t('admin:adminEventSources.counts', {
                      count: source.total,
                      upcoming: source.upcoming,
                    })}
                    {source.lastImportedAt ? (
                      <>
                        {' · '}
                        {t('admin:adminEventSources.lastAdded')}{' '}
                        <ListingDate value={source.lastImportedAt} />
                      </>
                    ) : null}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </StudioPanel>
  );
}
