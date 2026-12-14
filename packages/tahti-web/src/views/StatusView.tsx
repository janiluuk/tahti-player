import 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
  ViewShell,
} from '@tahti-player/ui';

import { fetchPlatformStatus } from '../api/client';
import type { PlatformStatus } from '../api/types';
import { PageBackLink } from '../components/PageBackLink';
import { PageError, PageLoading } from '../components/PageStates';
import { numericDateTime } from '../lib/relativeDate';
import { useSnapshotFetch } from '../lib/useSnapshotFetch';

function stateClass(state: string): string {
  if (state === 'ok' || state === 'healthy') {
    return 'text-primary-strong';
  }
  if (state === 'degraded') {
    return 'text-foreground';
  }
  return 'text-accent-red-strong';
}

function stateLabel(state: string, t: TFunction<['web', 'help']>): string {
  switch (state) {
    case 'ok':
      return t('help:statusPage.states.ok');
    case 'healthy':
      return t('help:statusPage.states.healthy');
    case 'degraded':
      return t('help:statusPage.states.degraded');
    case 'down':
      return t('help:statusPage.states.down');
    case 'error':
      return t('help:statusPage.states.error');
    default:
      return state;
  }
}

export function StatusView() {
  const { t } = useTranslation(['web', 'help']);
  const {
    data,
    error: loadError,
    loading,
    retry,
  } = useSnapshotFetch<PlatformStatus>('platform-status', async () => {
    const res = await fetchPlatformStatus();
    const reason = res.meta.source === 'api' ? (res.meta.reason ?? null) : null;
    if (reason !== null && Object.keys(res.data.checks).length === 0) {
      throw new Error(reason);
    }
    return res.data;
  });

  return (
    <ViewShell
      title={t('help:statusPage.status')}
      classes={{ root: 'px-0 pt-0 mx-auto max-w-3xl', content: 'gap-4' }}
    >
      <PageBackLink to="/help" label={t('help:statusPage.helpCenter')} />
      {loading && <PageLoading label={t('loading.checking')} />}
      {!loading && !data && (
        <PageError
          title={t('loadErrors.couldNotLoadPlatformStatus')}
          description={loadError ?? undefined}
          onRetry={retry}
        />
      )}
      {!loading && data && (
        <>
          <p
            className={`font-display text-2xl font-bold ${stateClass(data.status)}`}
          >
            {stateLabel(data.status, t)}
          </p>
          <dl className="text-foreground-secondary grid gap-2 text-sm sm:grid-cols-2">
            {data.version && (
              <div>
                <dt className="text-xs uppercase">
                  {t('help:statusPage.version')}
                </dt>
                <dd className="text-foreground">{data.version}</dd>
              </div>
            )}
            {typeof data.uptimeSec === 'number' && (
              <div>
                <dt className="text-xs uppercase">
                  {t('help:statusPage.uptime')}
                </dt>
                <dd className="text-foreground">
                  {Math.floor(data.uptimeSec / 60)} min
                </dd>
              </div>
            )}
            {data.ts && (
              <div>
                <dt className="text-xs uppercase">
                  {t('help:statusPage.checked')}
                </dt>
                <dd className="text-foreground">{numericDateTime(data.ts)}</dd>
              </div>
            )}
          </dl>
          {Object.keys(data.checks).length === 0 ? (
            <PageError
              title={t('loadErrors.noHealthChecksReported')}
              description={t('loadErrors.theApiDidNotAnswer')}
              onRetry={retry}
            />
          ) : (
            <>
              <DataTable>
                <DataTableHead>
                  <DataTableRow>
                    <DataTableHeaderCell>
                      {t('help:statusPage.check')}
                    </DataTableHeaderCell>
                    <DataTableHeaderCell>
                      {t('help:statusPage.state')}
                    </DataTableHeaderCell>
                    <DataTableHeaderCell>
                      {t('help:statusPage.latency')}
                    </DataTableHeaderCell>
                    <DataTableHeaderCell>
                      {t('help:statusPage.detail')}
                    </DataTableHeaderCell>
                  </DataTableRow>
                </DataTableHead>
                <DataTableBody>
                  {Object.entries(data.checks).map(([id, check]) => (
                    <DataTableRow key={id}>
                      <DataTableCell className="font-medium">
                        {id}
                        {check.critical ? ' *' : ''}
                      </DataTableCell>
                      <DataTableCell
                        className={`py-2 pr-3 ${stateClass(check.state)}`}
                      >
                        {stateLabel(check.state, t)}
                      </DataTableCell>
                      <DataTableCell className="text-foreground-secondary">
                        {typeof check.latencyMs === 'number'
                          ? `${check.latencyMs} ms`
                          : '—'}
                      </DataTableCell>
                      <DataTableCell className="text-foreground-secondary text-xs">
                        {check.detail ?? ''}
                      </DataTableCell>
                    </DataTableRow>
                  ))}
                </DataTableBody>
              </DataTable>
              <p className="text-foreground-secondary text-xs">
                * Critical dependency
              </p>
            </>
          )}
        </>
      )}

      <dl className="text-foreground-secondary border-border grid gap-2 border-t pt-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs uppercase">
            {t('help:statusPage.clientVersion')}
          </dt>
          <dd className="text-foreground">{__APP_VERSION__.split('+')[0]}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase">{t('help:statusPage.tagged')}</dt>
          <dd className="text-foreground">
            {numericDateTime(__RELEASE_TAG_DATE__)}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase">{t('help:statusPage.deployed')}</dt>
          <dd className="text-foreground">{numericDateTime(__BUILD_TIME__)}</dd>
        </div>
      </dl>
    </ViewShell>
  );
}
