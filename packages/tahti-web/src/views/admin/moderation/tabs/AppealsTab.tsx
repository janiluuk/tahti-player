import { Link } from '@tanstack/react-router';
import {
  CheckCircle2Icon,
  Clock3Icon,
  ListFilterIcon,
  XCircleIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input } from '@tahti-player/ui';

import {
  fetchAdminPatternFraudAppeals,
  isAppealClosed,
  resolvePatternFraudAppeal,
  type AdminPatternFraudAppeal,
  type PatternFraudAppealStatus,
} from '../../../../api/pattern-fraud-appeals';
import { ListingDate } from '../../../../components/ListingDate';
import { PageEmpty, PageLoading } from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../../../lib/useSnapshotFetch';
import { ModerationTabs } from '../ModerationTabs';

type Filter = PatternFraudAppealStatus | 'all';

const FILTERS: { id: Filter; icon: typeof ListFilterIcon }[] = [
  { id: 'OPEN', icon: Clock3Icon },
  { id: 'REVIEWING', icon: Clock3Icon },
  { id: 'ACTIONED', icon: CheckCircle2Icon },
  { id: 'DISMISSED', icon: XCircleIcon },
  { id: 'all', icon: ListFilterIcon },
];

function AppealActions({
  appeal,
  onDone,
}: {
  appeal: AdminPatternFraudAppeal;
  onDone: () => void;
}) {
  const { t } = useTranslation('admin');
  const [note, setNote] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAppealClosed(appeal.status)) {
    return (
      <div className="text-foreground-secondary max-w-xs text-xs">
        {t(`adminAppeals.filter.${appeal.status}`)}
        {appeal.resolutionNote ? (
          <p className="mt-0.5">{appeal.resolutionNote}</p>
        ) : null}
      </div>
    );
  }

  const resolve = (status: 'REVIEWING' | 'ACTIONED' | 'DISMISSED') => {
    setPending(true);
    setError(null);
    void resolvePatternFraudAppeal(
      appeal.id,
      status,
      note.trim() || undefined,
    ).then((result) => {
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone();
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        aria-label={t('adminAppeals.noteAria')}
        placeholder={t('adminAppeals.notePlaceholder')}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        className="h-7 max-w-xs text-xs"
      />
      <div className="flex flex-wrap gap-1.5">
        {appeal.status === 'OPEN' ? (
          <Button
            className="gap-1.5"
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() => resolve('REVIEWING')}
          >
            <Clock3Icon size={14} aria-hidden />
            {t('adminAppeals.startReview')}
          </Button>
        ) : null}
        <Button
          className="gap-1.5"
          size="sm"
          disabled={pending}
          onClick={() => resolve('ACTIONED')}
        >
          <CheckCircle2Icon size={14} aria-hidden />
          {t('adminAppeals.uphold')}
        </Button>
        <Button
          className="gap-1.5"
          size="sm"
          variant="text"
          disabled={pending}
          onClick={() => resolve('DISMISSED')}
        >
          <XCircleIcon size={14} aria-hidden />
          {t('adminAppeals.keepFlag')}
        </Button>
      </div>
      <p className="text-foreground-secondary text-xs">
        {t('adminAppeals.artistIsTold')}
      </p>
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
    </div>
  );
}

/** Appeals artists filed against a pattern-fraud flag on their downloads.
 * Closing one (upheld or flag kept) notifies the artist with the note. */
export function AppealsTab() {
  const { t } = useTranslation('admin');
  const [filter, setFilter] = useState<Filter>('OPEN');
  const snapshot = useSnapshotFetch<AdminPatternFraudAppeal[]>(
    `admin-appeals:${filter}`,
    async () =>
      apiResult(
        await fetchAdminPatternFraudAppeals(
          filter === 'all' ? undefined : filter,
        ),
      ),
  );
  const appeals = snapshot.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-foreground-secondary text-sm">
        {t('adminAppeals.intro')}
      </p>
      <ModerationTabs
        activeId={filter}
        items={FILTERS.map((item) => ({
          id: item.id,
          label: t(`adminAppeals.filter.${item.id}`),
          icon: item.icon,
        }))}
        ariaLabel={t('adminAppeals.statusAria')}
        onChange={(id) => setFilter(id as Filter)}
      />
      <StudioPanel>
        {snapshot.loading ? (
          <PageLoading label={t('adminAppeals.loading')} />
        ) : appeals.length === 0 ? (
          <PageEmpty title={t('adminAppeals.empty')} />
        ) : (
          <ul className="divide-border divide-y">
            {appeals.map((appeal) => (
              <li
                key={appeal.id}
                data-testid="admin-appeal"
                className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
                  <div className="font-medium">
                    {appeal.code.replace(/_/g, ' ').toLowerCase()} ·{' '}
                    <Link
                      to="/u/$username"
                      params={{ username: appeal.artistUsername }}
                      className="text-primary-strong font-normal hover:underline"
                    >
                      {appeal.artistDisplayName}
                    </Link>
                  </div>
                  <p className="whitespace-pre-wrap">{appeal.body}</p>
                  <span className="text-foreground-secondary text-xs">
                    <ListingDate value={appeal.createdAt} />
                  </span>
                </div>
                <AppealActions appeal={appeal} onDone={snapshot.retry} />
              </li>
            ))}
          </ul>
        )}
      </StudioPanel>
    </div>
  );
}
