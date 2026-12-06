import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Dialog, InlineError } from '@tahti-player/ui';

import {
  fetchAdminCronHistory,
  formatRunDuration,
  type AdminCronRun,
} from '../../../api/admin';
import { PageEmpty, PageLoading } from '../../../components/PageStates';
import { dateLocaleTag } from '../../../lib/locale';
import { cronOutcomeColor, cronOutcomeLabel } from './cronOutcome';

export function CronHistoryDialog({
  jobName,
  onClose,
}: {
  jobName: string | null;
  onClose: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [runs, setRuns] = useState<AdminCronRun[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobName) {
      return;
    }
    let cancelled = false;
    setRuns(null);
    setError(null);
    void fetchAdminCronHistory(jobName).then((result) => {
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRuns(result.runs);
      setTotal(result.total);
    });
    return () => {
      cancelled = true;
    };
  }, [jobName]);

  const failures = runs?.filter(
    (run) => run.outcome && run.outcome !== 'SUCCESS',
  ).length;

  return (
    <Dialog.Root
      isOpen={jobName !== null}
      onClose={onClose}
      className="max-w-lg"
    >
      <Dialog.Title>
        {t('admin:adminBatch30i.jobRuns', { job: jobName })}
      </Dialog.Title>
      {runs && runs.length > 0 ? (
        <Dialog.Description>
          {total > runs.length
            ? t('admin:adminBatch30i.latestRuns', {
                shown: runs.length,
                total,
              })
            : t('admin:adminBatch30i.runCount', { count: runs.length })}
          {failures
            ? t('admin:adminBatch30i.failedCount', { count: failures })
            : ''}
          .
        </Dialog.Description>
      ) : null}
      {error ? (
        <InlineError>{error}</InlineError>
      ) : runs === null ? (
        <PageLoading label={t('admin:loading.loadingRuns')} />
      ) : runs.length === 0 ? (
        <PageEmpty title={t('admin:empties.jobNeverRan')} />
      ) : (
        <ul className="divide-border max-h-96 divide-y overflow-y-auto">
          {runs.map((run) => (
            <li key={run.id} className="flex flex-col gap-1 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <time dateTime={run.startedAt}>
                  {new Date(run.startedAt).toLocaleString(dateLocaleTag())}
                </time>
                <div className="flex items-center gap-2">
                  <span className="text-foreground-secondary text-xs">
                    {formatRunDuration(run.durationMs)}
                  </span>
                  <Badge variant="pill" color={cronOutcomeColor(run.outcome)}>
                    {cronOutcomeLabel(run.outcome)}
                  </Badge>
                </div>
              </div>
              {run.errorMessage ? (
                <code className="text-accent-red-strong text-xs break-words">
                  {run.errorMessage}
                </code>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <Dialog.Actions>
        <Dialog.Close>{t('admin:cronHistoryDialogText.close')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
