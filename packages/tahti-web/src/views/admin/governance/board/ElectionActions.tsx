import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, EditIconButton, InlineError, Input } from '@tahti-player/ui';

import type { BoardActionResult } from '../../../../api/admin/admin-governance-board';
import {
  cancelAdminElection,
  updateAdminElection,
  type AdminElection,
} from '../../../../api/admin/admin-governance-elections';
import { adminT } from '../../../../lib/webT';

type Mode = 'idle' | 'edit' | 'cancel';

/** What the board can still do with an open election. */
export function ElectionActions({
  election,
  onChanged,
}: {
  election: AdminElection;
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [mode, setMode] = useState<Mode>('idle');
  const [title, setTitle] = useState(election.title);
  const [seats, setSeats] = useState(String(election.seats));
  const [closeAt, setCloseAt] = useState(
    election.nominationsCloseAt?.slice(0, 10) ?? '',
  );
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (election.decidedAt || election.cancelledAt) {
    return null;
  }

  const run = (action: () => Promise<BoardActionResult>) => {
    setBusy(true);
    setError(null);
    void action().then((result) => {
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMode('idle');
      onChanged();
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {mode === 'idle' ? (
        <div className="flex flex-wrap gap-2">
          <EditIconButton
            label={t('admin:electionActionsLabels.editElectionTitle', {
              title: election.title,
            })}
            onClick={() => setMode('edit')}
          />
          <Button
            size="sm"
            variant="secondary"
            aria-label={t('admin:electionActionsLabels.cancelElectionTitle', {
              title: election.title,
            })}
            onClick={() => setMode('cancel')}
          >
            {t('admin:electionActions.cancelElection')}
          </Button>
        </div>
      ) : null}
      {mode === 'edit' ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const seatCount = Number(seats);
            if (!title.trim()) {
              setError(adminT()('admin:governanceErrors30i.electionTitle'));
              return;
            }
            if (
              !Number.isInteger(seatCount) ||
              seatCount < 1 ||
              seatCount > 20
            ) {
              setError(adminT()('admin:governanceErrors30i.seats'));
              return;
            }
            run(() =>
              updateAdminElection(election.id, {
                title: title.trim(),
                seats: seatCount,
                nominationsCloseAt: closeAt || null,
              }),
            );
          }}
        >
          <Input
            label={t('admin:electionActions.title')}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            label={t('admin:electionActions.seats')}
            inputMode="numeric"
            value={seats}
            disabled={election.role === 'CHAIR'}
            onChange={(e) => setSeats(e.target.value)}
          />
          <Input
            label={t('admin:electionActions.nominationsClose')}
            type="date"
            value={closeAt}
            onChange={(e) => setCloseAt(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={busy}>
            {t('admin:electionActions.saveElection')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => setMode('idle')}
          >
            {t('admin:electionActions.back')}
          </Button>
        </form>
      ) : null}
      {mode === 'cancel' ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) {
              setError(adminT()('admin:governanceErrors30i.cancelReason'));
              return;
            }
            run(() => cancelAdminElection(election.id, reason));
          }}
        >
          <Input
            label={t('admin:electionActions.whyIsItCancelled')}
            value={reason}
            maxLength={1000}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button type="submit" size="sm" intent="danger" disabled={busy}>
            {t('admin:electionActions.cancelTheElection')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => setMode('idle')}
          >
            {t('admin:electionActions.back')}
          </Button>
        </form>
      ) : null}
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
    </div>
  );
}
