import {
  BanIcon,
  CheckCircle2Icon,
  Clock3Icon,
  CopyIcon,
  FileTextIcon,
  ListFilterIcon,
  LoaderCircleIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, InlineError } from '@tahti-player/ui';

import {
  fetchAdminFeatureRequestReports,
  fetchAdminFeatureRequests,
  generateFeatureRequestQuarterlyReport,
  updateFeatureRequestStatus,
  type AdminFeatureRequestRow,
  type AdminFeatureRequestStatus,
} from '../../../../api/admin';
import type { GovernanceQuarterlyReport } from '../../../../api/types';
import { PageEmpty, PageLoading } from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { adminT, webT } from '../../../../lib/webT';
import { ModerationTabs } from '../ModerationTabs';

function currentQuarterLabel(): string {
  const now = new Date();
  const quarter = Math.floor(now.getUTCMonth() / 3) + 1;
  return `Q${quarter} ${now.getUTCFullYear()}`;
}

function QuarterlyReportsPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [reports, setReports] = useState<GovernanceQuarterlyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = () => {
    setLoading(true);
    void fetchAdminFeatureRequestReports().then((res) => {
      setReports(res.data);
      setLoading(false);
    });
  };

  useEffect(reload, []);

  return (
    <StudioPanel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-sm font-bold">
          {t('admin:featureRequestsTab.quarterlyReviewReports')}
        </h2>
        <Button
          className="gap-1.5"
          size="sm"
          variant="secondary"
          disabled={generating}
          onClick={() => {
            setGenerating(true);
            setError(null);
            void generateFeatureRequestQuarterlyReport().then((result) => {
              setGenerating(false);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              reload();
            });
          }}
        >
          <FileTextIcon size={14} aria-hidden />
          {generating
            ? webT()('strings50n.generating')
            : webT()('strings50n.generateQuarter', {
                quarter: currentQuarterLabel(),
              })}
        </Button>
      </div>
      {error && (
        <InlineError textSize="xs" className="mt-2">
          {error}
        </InlineError>
      )}
      {loading ? (
        <PageLoading label={t('admin:loading.loadingReports')} />
      ) : reports.length === 0 ? (
        <PageEmpty title={t('admin:empties.noQuarterlyReportsGeneratedYet')} />
      ) : (
        <ul className="divide-border mt-2 divide-y">
          {reports.map((report) => (
            <li
              key={report.id}
              className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
            >
              <div>
                {report.downloadUrl ? (
                  <a
                    href={report.downloadUrl}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    Q{report.quarter} {report.year}
                  </a>
                ) : (
                  <span className="font-medium">
                    Q{report.quarter} {report.year}
                  </span>
                )}
                <span className="text-foreground-secondary ml-2 text-xs">
                  by {report.generatedByDisplayName}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </StudioPanel>
  );
}

function filters(
  t: TFunction<['web', 'admin']>,
): { id: AdminFeatureRequestStatus | 'all'; label: string }[] {
  return [
    { id: 'all', label: 'All' },
    { id: 'OPEN', label: t('featureRequestsTabMore.open') },
    { id: 'PLANNED', label: t('featureRequestsTabMore.planned') },
    { id: 'IN_PROGRESS', label: t('featureRequestsTabMore.inProgress') },
    { id: 'DONE', label: t('featureRequestsTabMore.done') },
    { id: 'DECLINED', label: t('featureRequestsTabMore.declined') },
  ];
}

const FILTER_TAB_ICONS = {
  all: ListFilterIcon,
  OPEN: Clock3Icon,
  PLANNED: Clock3Icon,
  IN_PROGRESS: LoaderCircleIcon,
  DONE: CheckCircle2Icon,
  DECLINED: BanIcon,
  DUPLICATE: CopyIcon,
};

function statusBadge(status: AdminFeatureRequestStatus): {
  label: string;
  color: 'orange' | 'cyan' | 'green' | 'secondary';
} {
  switch (status) {
    case 'OPEN':
      return {
        label: adminT()('featureRequestsTabMore.open'),
        color: 'orange',
      };
    case 'PLANNED':
      return {
        label: adminT()('featureRequestsTabMore.planned'),
        color: 'cyan',
      };
    case 'IN_PROGRESS':
      return {
        label: adminT()('featureRequestsTabMore.inProgress'),
        color: 'cyan',
      };
    case 'DONE':
      return { label: adminT()('featureRequestsTabMore.done'), color: 'green' };
    default:
      return {
        label: adminT()('featureRequestsTabMore.declined'),
        color: 'secondary',
      };
  }
}

function RowActions({
  row,
  onDone,
}: {
  row: AdminFeatureRequestRow;
  onDone: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [pending, setPending] = useState(false);
  const terminal = row.status === 'DONE' || row.status === 'DECLINED';

  const apply = (status: AdminFeatureRequestStatus) => {
    setPending(true);
    void updateFeatureRequestStatus(row.id, status).then((result) => {
      setPending(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onDone();
    });
  };

  if (terminal) {
    return (
      <Button
        className="gap-1.5"
        size="sm"
        variant="text"
        disabled={pending}
        onClick={() => apply('OPEN')}
      >
        <Clock3Icon size={14} aria-hidden />
        {t('admin:featureRequestsTab.reopen')}
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        className="gap-1.5"
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() => apply('PLANNED')}
      >
        <Clock3Icon size={14} aria-hidden />
        {t('admin:featureRequestsTab.plan')}
      </Button>
      <Button
        className="gap-1.5"
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() => apply('IN_PROGRESS')}
      >
        <LoaderCircleIcon size={14} aria-hidden />
        {t('admin:featureRequestsTab.inProgress')}
      </Button>
      <Button
        className="gap-1.5"
        size="sm"
        disabled={pending}
        onClick={() => apply('DONE')}
      >
        <CheckCircle2Icon size={14} aria-hidden />
        {t('admin:featureRequestsTab.done')}
      </Button>
      <Button
        className="gap-1.5"
        size="sm"
        variant="text"
        disabled={pending}
        onClick={() => apply('DECLINED')}
      >
        <BanIcon size={14} aria-hidden />
        {t('admin:featureRequestsTab.decline')}
      </Button>
    </div>
  );
}

/** Feature requests tab — ported as-is from the standalone admin route (see
 * AdminModerationView). Member-suggested features, ranked by votes. */
export function FeatureRequestsTab() {
  const { t } = useTranslation(['web', 'admin']);
  const [filter, setFilter] = useState<AdminFeatureRequestStatus | 'all'>(
    'OPEN',
  );
  const [rows, setRows] = useState<AdminFeatureRequestRow[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = () => {
    setLoading(true);
    void fetchAdminFeatureRequests(filter === 'all' ? undefined : filter).then(
      (res) => {
        setRows([...res.data].sort((a, b) => b.voteCount - a.voteCount));
        setLoading(false);
      },
    );
  };

  useEffect(reload, [filter]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-foreground-secondary text-sm">
        {t('admin:featureRequestsTab.memberSuggestedFeaturesRankedBy')}
      </p>

      <QuarterlyReportsPanel />

      <ModerationTabs
        activeId={filter}
        items={filters(t).map((item) => ({
          ...item,
          icon: FILTER_TAB_ICONS[item.id],
        }))}
        ariaLabel={t('admin:listenAdminStringsBatch37.featureRequestStatus')}
        onChange={(id) => setFilter(id as AdminFeatureRequestStatus | 'all')}
      />

      <StudioPanel>
        {loading ? (
          <PageLoading label={t('admin:loading.loadingFeatureRequests')} />
        ) : rows.length === 0 ? (
          <PageEmpty title={t('admin:empties.noFeatureRequestsInThisView')} />
        ) : (
          <ul className="divide-border divide-y">
            {rows.map((r) => {
              const badge = statusBadge(r.status);
              return (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-medium">
                      {r.title}
                      <Badge variant="pill" color={badge.color}>
                        {badge.label}
                      </Badge>
                    </div>
                    <div className="text-foreground-secondary text-xs">
                      {r.voteCount} votes · by @{r.proposerUsername}
                      {r.reviewNote ? ` · ${r.reviewNote}` : ''}
                    </div>
                  </div>
                  <RowActions row={r} onDone={reload} />
                </li>
              );
            })}
          </ul>
        )}
      </StudioPanel>
    </div>
  );
}
