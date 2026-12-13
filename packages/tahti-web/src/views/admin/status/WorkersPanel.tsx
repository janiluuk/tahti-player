import { CpuIcon, HistoryIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Alert, Badge, Button, Dialog, InlineError } from '@tahti-player/ui';

import {
  fetchAdminWorkerHistory,
  fetchAdminWorkers,
  type AdminWorker,
  type AdminWorkerJobEvent,
  type AdminWorkerLaneCoverage,
} from '../../../api/admin';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { humanizePastDate } from '../../../lib/humanizeDate';
import { dateLocaleTag } from '../../../lib/locale';
import { numericDateTime } from '../../../lib/relativeDate';

const EVENT_COLORS: Record<
  AdminWorkerJobEvent['status'],
  'green' | 'red' | 'cyan'
> = {
  completed: 'green',
  failed: 'red',
  active: 'cyan',
};

const EVENT_STATUS_KEYS = {
  completed: 'admin:workersPanelBatch33.statusCompleted',
  failed: 'admin:workersPanelBatch33.statusFailed',
  active: 'admin:workersPanelBatch33.statusActive',
} as const satisfies Record<AdminWorkerJobEvent['status'], string>;

function emptyLanes(coverage: AdminWorkerLaneCoverage[]): string[] {
  return coverage
    .filter((row) => row.onlineWorkers === 0)
    .map((row) => row.lane)
    .sort();
}

function WorkerHistoryDialog({
  worker,
  onClose,
}: {
  worker: AdminWorker | null;
  onClose: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [history, setHistory] = useState<AdminWorkerJobEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!worker) {
      return;
    }
    let cancelled = false;
    setHistory(null);
    setError(null);
    void fetchAdminWorkerHistory(worker.name).then((result) => {
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setHistory(result.history);
    });
    return () => {
      cancelled = true;
    };
  }, [worker]);

  return (
    <Dialog.Root
      isOpen={worker !== null}
      onClose={onClose}
      className="max-w-lg"
    >
      <Dialog.Title>
        {t('admin:workersPanelBatch33.jobHistory', {
          name: worker?.name ?? '',
        })}
      </Dialog.Title>
      {error ? (
        <InlineError>{error}</InlineError>
      ) : history === null ? (
        <PageLoading label={t('admin:loading.loadingHistory')} />
      ) : history.length === 0 ? (
        <PageEmpty title={t('admin:empties.noJobsRecorded')} />
      ) : (
        <ul className="divide-border max-h-96 divide-y overflow-y-auto">
          {history.map((event) => (
            <li
              key={`${event.jobId}-${event.at}-${event.status}`}
              className="flex flex-col gap-1 py-2 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">
                  {event.jobName}{' '}
                  <span className="text-foreground-secondary font-normal">
                    #{event.jobId}
                  </span>
                </span>
                <Badge variant="pill" color={EVENT_COLORS[event.status]}>
                  {t(EVENT_STATUS_KEYS[event.status])}
                </Badge>
              </div>
              <time
                dateTime={event.at}
                className="text-foreground-secondary text-xs"
              >
                {numericDateTime(event.at)}
              </time>
              {event.errorMessage ? (
                <code className="text-accent-red-strong text-xs break-words">
                  {event.errorMessage}
                </code>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <Dialog.Actions>
        <Dialog.Close>{t('admin:workersPanel.close')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}

export function WorkersPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [workers, setWorkers] = useState<AdminWorker[] | null>(null);
  const [laneCoverage, setLaneCoverage] = useState<AdminWorkerLaneCoverage[]>(
    [],
  );
  const [error, setError] = useState<string | null>(null);
  const [historyFor, setHistoryFor] = useState<AdminWorker | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await fetchAdminWorkers();
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setWorkers(result.workers);
    setLaneCoverage(result.laneCoverage);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const offline = workers?.filter((worker) => worker.status === 'offline');
  const uncovered = emptyLanes(laneCoverage);

  return (
    <StudioPanel
      compact
      icon={CpuIcon}
      title={t('admin:workersPanel.workers')}
      description={
        offline && offline.length > 0
          ? t('admin:workersPanelBatch33.offlineCount', {
              offline: offline.length,
              total: workers?.length ?? 0,
            })
          : t('admin:workersPanelBatch33.description')
      }
    >
      {error ? (
        <PageError
          title={t('admin:loadErrors.couldnTLoadWorkers')}
          description={error}
          onRetry={() => void load()}
        />
      ) : workers === null ? (
        <PageLoading label={t('admin:loading.loadingWorkers')} />
      ) : workers.length === 0 ? (
        <PageEmpty title={t('admin:empties.noWorkersReported')} />
      ) : (
        <div className="flex flex-col gap-3">
          {uncovered.length > 0 ? (
            <Alert
              tone="warning"
              title={t('admin:workersPanel.emptyLanesTitle')}
              data-testid="workers-empty-lanes"
            >
              {t('admin:workersPanel.emptyLanesBody', {
                lanes: new Intl.ListFormat(dateLocaleTag(), {
                  type: 'conjunction',
                }).format(uncovered),
              })}
            </Alert>
          ) : null}
          <ul className="divide-border divide-y">
            {workers.map((worker) => (
              <li
                key={worker.name}
                className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    {worker.name}
                    <Badge
                      variant="pill"
                      color={worker.status === 'online' ? 'green' : 'red'}
                    >
                      {worker.status === 'online'
                        ? t('admin:workersPanelStates.online')
                        : t('admin:workersPanelStates.offline')}
                    </Badge>
                    {worker.lanes.map((lane) => (
                      <Badge key={lane} variant="pill" color="secondary">
                        {lane}
                      </Badge>
                    ))}
                  </div>
                  <div className="text-foreground-secondary text-xs">
                    {[
                      worker.hostname,
                      worker.pid != null ? `pid ${worker.pid}` : null,
                      worker.updatedAt
                        ? t('admin:workersPanelBatch33.seen', {
                            when: humanizePastDate(worker.updatedAt),
                          })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  {worker.lastJobName ? (
                    <div className="text-foreground-secondary text-xs">
                      {t('admin:workersPanelBatch33.lastJob', {
                        name: worker.lastJobName,
                      })}
                      {worker.lastJobStatus ? ` (${worker.lastJobStatus})` : ''}
                      {worker.lastJobAt
                        ? ` · ${humanizePastDate(worker.lastJobAt)}`
                        : ''}
                    </div>
                  ) : null}
                </div>
                <Button
                  size="sm"
                  variant="text"
                  onClick={() => setHistoryFor(worker)}
                >
                  <HistoryIcon size={14} aria-hidden className="mr-1.5" />
                  {t('admin:workersPanel.history')}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <WorkerHistoryDialog
        worker={historyFor}
        onClose={() => setHistoryFor(null)}
      />
    </StudioPanel>
  );
}
