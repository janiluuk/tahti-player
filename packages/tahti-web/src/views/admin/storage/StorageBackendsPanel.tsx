import { CloudIcon, ServerIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Meter, StatTile } from '@tahti-player/ui';

import {
  fetchAdminStorageUsage,
  type MinioBackendUsage,
  type R2Usage,
  type StorageBucketUsage,
} from '../../../api/admin/admin-storage-usage';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { dateLocaleTag } from '../../../lib/locale';
import { formatBytes } from '../../../lib/storageFormat';
import { useSnapshotFetch } from '../../../lib/useSnapshotFetch';

function formatCount(value: number | null) {
  return value == null ? '—' : value.toLocaleString(dateLocaleTag());
}

function formatSince(iso: string | null) {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleString(dateLocaleTag(), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

function BucketTable({
  buckets,
  sentLabel,
}: {
  buckets: StorageBucketUsage[];
  sentLabel: string;
}) {
  const { t } = useTranslation(['web', 'admin']);
  if (buckets.length === 0) {
    return null;
  }
  return (
    <table className="mt-3 w-full text-sm">
      <thead>
        <tr className="text-foreground-secondary text-left text-xs uppercase">
          <th className="py-1 font-medium">
            {t('admin:storageBackends.bucket')}
          </th>
          <th className="py-1 text-right font-medium">
            {t('admin:storageBackends.size')}
          </th>
          <th className="py-1 text-right font-medium">
            {t('admin:storageBackends.objects')}
          </th>
          <th className="py-1 text-right font-medium">{sentLabel}</th>
        </tr>
      </thead>
      <tbody>
        {buckets.map((bucket) => (
          <tr key={bucket.name} className="border-border border-t">
            <td className="py-1.5 font-mono text-xs">{bucket.name}</td>
            <td className="py-1.5 text-right tabular-nums">
              {formatBytes(bucket.usedBytes)}
            </td>
            <td className="py-1.5 text-right tabular-nums">
              {formatCount(bucket.objects)}
            </td>
            <td className="py-1.5 text-right tabular-nums">
              {formatBytes(bucket.sentBytes)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MinioCard({ backend }: { backend: MinioBackendUsage }) {
  const { t } = useTranslation(['web', 'admin']);
  const pctUsed =
    backend.capacityBytes && backend.usedBytes != null
      ? (backend.usedBytes / backend.capacityBytes) * 100
      : null;
  return (
    <StudioPanel>
      <div
        className="@container flex flex-col gap-3"
        data-testid={`storage-backend-${backend.id}`}
      >
        <div className="flex items-center gap-2">
          <ServerIcon size={18} aria-hidden className="text-primary-strong" />
          <h3 className="font-display text-base font-bold">{backend.label}</h3>
          <span className="text-foreground-secondary text-xs">
            {t('admin:storageBackends.ownServer')}
          </span>
        </div>
        {!backend.reachable ? (
          <p className="text-accent-red-strong text-sm" role="status">
            {t('admin:storageBackends.unreachable', {
              error: backend.error ?? '',
            })}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4">
              <StatTile
                label={t('admin:storageBackends.used')}
                value={formatBytes(backend.usedBytes)}
                sublabel={t('admin:storageBackends.freeOf', {
                  free: formatBytes(backend.freeBytes),
                  total: formatBytes(backend.capacityBytes),
                })}
              />
              <StatTile
                label={t('admin:storageBackends.objects')}
                value={formatCount(backend.objects)}
              />
              <StatTile
                label={t('admin:storageBackends.served')}
                value={formatBytes(backend.sentBytes)}
                sublabel={t('admin:storageBackends.uploaded', {
                  size: formatBytes(backend.receivedBytes),
                })}
              />
              <StatTile
                label={t('admin:storageBackends.requests')}
                value={formatCount(backend.requests)}
              />
            </div>
            {pctUsed != null ? (
              <Meter
                value={pctUsed}
                aria-label={t('admin:storageBackends.diskUsed', {
                  name: backend.label,
                })}
                aria-valuetext={`${Math.round(pctUsed)}%`}
              />
            ) : null}
            <p className="text-foreground-secondary text-xs">
              {t('admin:storageBackends.countingSince', {
                date: formatSince(backend.countingSince),
              })}
            </p>
            <BucketTable
              buckets={backend.buckets}
              sentLabel={t('admin:storageBackends.served')}
            />
          </>
        )}
      </div>
    </StudioPanel>
  );
}

function R2RequestsChart({ days }: { days: R2Usage['days'] }) {
  const { t } = useTranslation(['web', 'admin']);
  const max = Math.max(
    1,
    ...days.map((day) => day.classARequests + day.classBRequests),
  );
  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-foreground-secondary text-xs uppercase">
        {t('admin:storageBackends.requestsPerDay')}
      </figcaption>
      <ol
        className="flex h-20 items-end gap-0.5"
        aria-label={t('admin:storageBackends.requestsPerDay')}
      >
        {days.map((day) => {
          const total = day.classARequests + day.classBRequests;
          const label = t('admin:storageBackends.dayRequests', {
            date: day.date,
            count: total,
            classA: day.classARequests,
            classB: day.classBRequests,
          });
          return (
            <li
              key={day.date}
              className="bg-primary/70 flex-1 rounded-t-sm"
              style={{ height: `${Math.max(2, (total / max) * 100)}%` }}
              title={label}
              aria-label={label}
            />
          );
        })}
      </ol>
    </figure>
  );
}

function R2Card({ r2 }: { r2: R2Usage }) {
  const { t } = useTranslation(['web', 'admin']);
  const classA = r2.days.reduce((total, day) => total + day.classARequests, 0);
  const classB = r2.days.reduce((total, day) => total + day.classBRequests, 0);
  const served = r2.days.reduce((total, day) => total + day.servedBytes, 0);
  return (
    <StudioPanel>
      <div
        className="@container flex flex-col gap-3"
        data-testid="storage-backend-r2"
      >
        <div className="flex items-center gap-2">
          <CloudIcon size={18} aria-hidden className="text-primary-strong" />
          <h3 className="font-display text-base font-bold">Cloudflare R2</h3>
        </div>
        {!r2.configured ? (
          <p className="text-foreground-secondary text-sm" role="status">
            {t('admin:storageBackends.r2NotConfigured')}
          </p>
        ) : r2.error ? (
          <p className="text-accent-red-strong text-sm" role="status">
            {t('admin:storageBackends.r2Error', { error: r2.error })}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4">
              <StatTile
                label={t('admin:storageBackends.used')}
                value={formatBytes(r2.usedBytes)}
                sublabel={t('admin:storageBackends.objectCount', {
                  count: r2.objects ?? 0,
                })}
              />
              <StatTile
                label={t('admin:storageBackends.served30')}
                value={formatBytes(served)}
                sublabel={t('admin:storageBackends.egressFree')}
              />
              <StatTile
                label={t('admin:storageBackends.requests30')}
                value={formatCount(classA + classB)}
                sublabel={t('admin:storageBackends.classSplit', {
                  classA: formatCount(classA),
                  classB: formatCount(classB),
                })}
              />
              <StatTile
                label={t('admin:storageBackends.estimate')}
                value={
                  r2.estimatedMonthlyUsd == null
                    ? '—'
                    : `$${r2.estimatedMonthlyUsd.toFixed(2)}`
                }
                sublabel={t('admin:storageBackends.estimateNote')}
              />
            </div>
            {r2.days.length > 0 ? <R2RequestsChart days={r2.days} /> : null}
            <BucketTable
              buckets={r2.buckets}
              sentLabel={t('admin:storageBackends.served30')}
            />
          </>
        )}
      </div>
    </StudioPanel>
  );
}

/** Space and traffic per storage backend: each self-hosted MinIO and
 * Cloudflare R2, so the board can watch costs and disk room. */
export function StorageBackendsPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const snapshot = useSnapshotFetch('admin-storage-usage', async () => {
    const result = await fetchAdminStorageUsage();
    return result.data;
  });
  return (
    <section
      className="flex flex-col gap-3"
      aria-labelledby="storage-backends-title"
    >
      <div>
        <h2
          id="storage-backends-title"
          className="font-display text-lg font-bold"
        >
          {t('admin:storageBackends.title')}
        </h2>
        <p className="text-foreground-secondary text-sm">
          {t('admin:storageBackends.description')}
        </p>
      </div>
      {snapshot.loading ? (
        <StudioPanel>
          <PageLoading label={t('admin:storageBackends.loading')} />
        </StudioPanel>
      ) : !snapshot.data ? (
        <StudioPanel>
          <PageError
            description={t('admin:storageBackends.loadError')}
            onRetry={snapshot.retry}
          />
        </StudioPanel>
      ) : snapshot.data.minio.length === 0 && !snapshot.data.r2.configured ? (
        <StudioPanel>
          <PageEmpty
            title={t('admin:storageBackends.tokensMissingTitle')}
            description={t('admin:storageBackends.tokensMissingBody')}
          />
        </StudioPanel>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {snapshot.data.minio.map((backend) => (
            <MinioCard key={backend.id} backend={backend} />
          ))}
          <R2Card r2={snapshot.data.r2} />
        </div>
      )}
    </section>
  );
}
