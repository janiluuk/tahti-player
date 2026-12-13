import { PlusIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Badge, Button, InlineError, Input, Select } from '@tahti-player/ui';

import {
  createAdminElection,
  fetchAdminElections,
  type AdminElection,
} from '../../../../api/admin/admin-governance-elections';
import {
  BOARD_ROLE_LABEL_KEYS,
  type GovernanceBoardRole,
} from '../../../../api/governance-board';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { numericDay } from '../../../../lib/relativeDate';
import { adminT } from '../../../../lib/webT';
import { boardRoleOptions } from './AddBoardTermForm';
import { ElectionActions } from './ElectionActions';
import { ElectionCandidates } from './ElectionCandidates';

export function electionStage(election: AdminElection): {
  label: string;
  color: 'green' | 'secondary' | 'yellow' | 'red';
} {
  if (election.cancelledAt) {
    return {
      label: i18n.t('governance:governanceLabels.stateCancelled'),
      color: 'red',
    };
  }
  if (election.decidedAt) {
    return {
      label: i18n.t('governance:electionsPanelText.decided'),
      color: 'secondary',
    };
  }
  if (
    election.nominationsCloseAt &&
    new Date(election.nominationsCloseAt) <= new Date()
  ) {
    return {
      label: i18n.t('admin:adminCoopText.nominationsClosed'),
      color: 'yellow',
    };
  }
  return {
    label: i18n.t('admin:adminCoopText.nominationsOpen'),
    color: 'green',
  };
}

function NewElectionForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useTranslation(['web', 'admin', 'governance']);
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<GovernanceBoardRole>('MEMBER');
  const [seats, setSeats] = useState('1');
  const [closeAt, setCloseAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const seatCount = Number(seats);
        if (!title.trim()) {
          setError(adminT()('admin:governanceErrors30i.electionTitle'));
          return;
        }
        if (!Number.isInteger(seatCount) || seatCount < 1 || seatCount > 20) {
          setError(adminT()('admin:governanceErrors30i.seats'));
          return;
        }
        setBusy(true);
        setError(null);
        void createAdminElection({
          title,
          role,
          seats: seatCount,
          ...(closeAt ? { nominationsCloseAt: closeAt } : {}),
        }).then((result) => {
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onClose();
          setTitle('');
          setCloseAt('');
          onCreated();
        });
      }}
    >
      <Input
        label={t('admin:electionsAdminPanel.title')}
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Select
        label={t('admin:electionsAdminPanel.role')}
        value={role}
        onValueChange={(value) => {
          setRole(value as GovernanceBoardRole);
          if (value === 'CHAIR') {
            setSeats('1');
          }
        }}
        options={boardRoleOptions(t)}
      />
      <div className="flex flex-wrap gap-2">
        <Input
          label={t('admin:electionsAdminPanel.seats')}
          inputMode="numeric"
          value={seats}
          disabled={role === 'CHAIR'}
          onChange={(e) => setSeats(e.target.value)}
        />
        <Input
          label={t('admin:electionsAdminPanel.nominationsCloseOptional')}
          type="date"
          value={closeAt}
          onChange={(e) => setCloseAt(e.target.value)}
        />
      </div>
      {error ? <InlineError>{error}</InlineError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {t('admin:electionsAdminPanel.callElection')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => onClose()}
        >
          {t('admin:electionsAdminPanel.cancel')}
        </Button>
      </div>
    </form>
  );
}

/** Board elections: call one, follow it to the result. */
export function ElectionsAdminPanel() {
  const { t } = useTranslation(['web', 'admin', 'governance']);
  const [elections, setElections] = useState<AdminElection[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const showEmpty = elections?.length === 0 && !loadError;

  const load = useCallback(async () => {
    const result = await fetchAdminElections();
    setElections(result.data);
    setLoadError(
      result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
    );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StudioPanel title={t('admin:electionsAdminPanel.elections')}>
      {composing ? (
        <NewElectionForm
          onClose={() => setComposing(false)}
          onCreated={() => void load()}
        />
      ) : elections === null || showEmpty ? null : (
        <Button size="sm" className="w-fit" onClick={() => setComposing(true)}>
          <PlusIcon size={16} aria-hidden />
          {t('admin:adminGovernance.callElection')}
        </Button>
      )}
      {elections === null ? (
        <PageLoading label={t('admin:loading.loadingElections')} />
      ) : loadError && elections.length === 0 ? (
        <PageError
          title={t('admin:loadErrors.couldNotLoadElections')}
          description={loadError}
          onRetry={() => {
            setElections(null);
            void load();
          }}
        />
      ) : elections.length === 0 ? (
        <PageEmpty
          title={t('admin:empties.noElectionsCalledYet')}
          action={
            composing ? undefined : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setComposing(true)}
              >
                <PlusIcon size={16} aria-hidden />
                {t('admin:adminGovernance.callElection')}
              </Button>
            )
          }
        />
      ) : (
        <ul className="divide-border divide-y">
          {elections.map((election) => {
            const stage = electionStage(election);
            return (
              <li
                key={election.id}
                className="flex flex-col gap-1 py-2 text-sm first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{election.title}</span>
                  <Badge variant="pill" color={stage.color}>
                    {stage.label}
                  </Badge>
                </div>
                <p className="text-foreground-secondary text-xs">
                  {t(BOARD_ROLE_LABEL_KEYS[election.role])} ·{' '}
                  {adminT()('admin:governanceErrors30i.seatCount', {
                    count: election.seats,
                  })}
                  {election.nominationsCloseAt
                    ? ` · ${adminT()('admin:adminBatch30k.nominationsClose', { date: numericDay(election.nominationsCloseAt) })}`
                    : ''}
                  {election.cancelReason ? ` · ${election.cancelReason}` : ''}
                </p>
                <ElectionCandidates
                  election={election}
                  onDecided={() => void load()}
                />
                <ElectionActions
                  election={election}
                  onChanged={() => void load()}
                />
              </li>
            );
          })}
        </ul>
      )}
    </StudioPanel>
  );
}
