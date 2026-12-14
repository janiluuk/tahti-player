import {
  AlertTriangleIcon,
  CheckIcon,
  ListFilterIcon,
  ShieldAlertIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button } from '@tahti-player/ui';

import {
  clearAdminRightsCheck,
  fetchAdminRightsChecks,
  type AdminRightsCheck,
  type AdminRightsCheckList,
  type AdminRightsView,
} from '../../api/admin';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { ModerationTabs } from './moderation/ModerationTabs';

const VIEWS: AdminRightsView[] = ['held', 'review', 'all'];
const VIEW_ICONS = {
  held: ShieldAlertIcon,
  review: AlertTriangleIcon,
  all: ListFilterIcon,
};

const EMPTY_LIST: AdminRightsCheckList = {
  items: [],
  counts: { CLEAN: 0, MATCH: 0, SIGNALS: 0, UNCHECKED: 0, ERROR: 0 },
  heldCount: 0,
  checkingCount: 0,
};

function canClear(check: AdminRightsCheck): boolean {
  return !check.clearedAt && (check.blocking || check.outcome === 'ERROR');
}

function RightsCheckRow({
  check,
  busy,
  onClear,
}: {
  check: AdminRightsCheck;
  busy: boolean;
  onClear: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const match = check.match
    ? [check.match.artist, check.match.title].filter(Boolean).join(' – ')
    : '';
  const clues = [
    check.signals.isrc
      ? t('admin:adminRights.isrc', { isrc: check.signals.isrc })
      : '',
    check.signals.label
      ? t('admin:adminRights.label', { label: check.signals.label })
      : '',
    ...check.signals.storeMarkers,
  ].filter(Boolean);
  return (
    <li className="flex flex-wrap items-start gap-3 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{check.title}</span>
          <Badge
            variant="pill"
            color={
              check.blocking && !check.clearedAt
                ? 'red'
                : check.outcome === 'CLEAN'
                  ? 'secondary'
                  : 'yellow'
            }
          >
            {t(`admin:adminRights.outcome.${check.outcome}`)}
          </Badge>
          {check.clearedAt ? (
            <Badge variant="pill" color="secondary">
              {t('admin:adminRights.cleared')}
            </Badge>
          ) : null}
        </div>
        {check.owner ? (
          <div className="text-foreground-secondary text-xs">
            {check.owner.displayName} · @{check.owner.username}
          </div>
        ) : null}
        {match ? (
          <div className="mt-1 text-sm">
            {check.topScore !== null
              ? t('admin:adminRights.matchesScore', {
                  match,
                  score: Math.round(check.topScore * 100),
                })
              : t('admin:adminRights.matches', { match })}
          </div>
        ) : null}
        {clues.length > 0 ? (
          <div className="text-foreground-secondary mt-1 text-xs">
            {t('admin:adminRights.clues', { clues: clues.join(' · ') })}
          </div>
        ) : null}
        <div className="text-foreground-secondary mt-1 text-xs">
          {t(`admin:adminRights.subject.${check.subjectType}`)} ·{' '}
          <ListingDate value={check.createdAt} />
        </div>
      </div>
      {canClear(check) ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={onClear}
          aria-label={t('admin:adminRights.clearTitle', { title: check.title })}
        >
          <CheckIcon size={14} aria-hidden className="mr-1.5" />
          {check.rightsState === 'HELD' || check.rightsState === 'CHECKING'
            ? t('admin:adminRights.release')
            : t('admin:adminRights.clear')}
        </Button>
      ) : null}
    </li>
  );
}

/** Copyright screening results: tracks held on a match wait here until the
 * board releases them; matches and store clues that went out are listed
 * for a second look. */
export function AdminRightsReviewPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [view, setView] = useState<AdminRightsView>('held');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const snapshot = useSnapshotFetch<AdminRightsCheckList>(
    `admin-rights-checks:${view}`,
    async () => apiResult(await fetchAdminRightsChecks(view)),
  );
  const list = snapshot.data;
  const items = list?.items ?? [];

  const clear = async (check: AdminRightsCheck) => {
    setBusyId(check.id);
    const result = await clearAdminRightsCheck(check.id);
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    snapshot.mutate((current) => {
      const base = current ?? EMPTY_LIST;
      return {
        ...base,
        items: base.items
          .map((item) =>
            item.id === check.id
              ? { ...item, clearedAt: new Date().toISOString() }
              : item,
          )
          .filter((item) => view !== 'held' || !item.clearedAt),
      };
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <StudioPanel>
        <ModerationTabs
          activeId={view}
          items={VIEWS.map((id) => ({
            id,
            label: t(`admin:adminRights.view.${id}`),
            icon: VIEW_ICONS[id],
          }))}
          ariaLabel={t('admin:adminRights.viewAria')}
          onChange={(id) => setView(id as AdminRightsView)}
        />
        {list ? (
          <p
            className="text-foreground-secondary mt-3 text-xs"
            data-testid="rights-summary"
          >
            {t('admin:adminRights.summary', {
              clean: list.counts.CLEAN,
              matched: list.counts.MATCH,
              clues: list.counts.SIGNALS,
              failed: list.counts.ERROR,
              held: list.heldCount,
              checking: list.checkingCount,
            })}
          </p>
        ) : null}
      </StudioPanel>
      <StudioPanel
        title={t('admin:adminRights.queueTitle', { count: items.length })}
      >
        {snapshot.loading ? (
          <PageLoading label={t('admin:adminRights.loading')} />
        ) : error ? (
          <PageError description={error} />
        ) : items.length === 0 ? (
          <PageEmpty title={t(`admin:adminRights.empty.${view}`)} />
        ) : (
          <ul className="divide-border divide-y">
            {items.map((check) => (
              <RightsCheckRow
                key={check.id}
                check={check}
                busy={busyId === check.id}
                onClear={() => void clear(check)}
              />
            ))}
          </ul>
        )}
      </StudioPanel>
    </div>
  );
}
