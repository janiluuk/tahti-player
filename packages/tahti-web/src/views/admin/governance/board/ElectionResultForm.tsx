import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input, Toggle } from '@tahti-player/ui';

import {
  recordElectionResult,
  type AdminElection,
  type AdminElectionCandidate,
} from '../../../../api/admin/admin-governance-elections';
import { adminT } from '../../../../lib/webT';

/** Mark who the meeting elected and the term they start. */
export function ElectionResultForm({
  election,
  candidates,
  onRecorded,
}: {
  election: AdminElection;
  candidates: AdminElectionCandidate[];
  onRecorded: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [open, setOpen] = useState(false);
  const [elected, setElected] = useState<string[]>([]);
  const [termStart, setTermStart] = useState('');
  const [termEnd, setTermEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const standing = candidates.filter(
    (c): c is AdminElectionCandidate & { userId: string } =>
      !c.withdrawnAt && Boolean(c.userId),
  );

  if (election.decidedAt || election.cancelledAt || standing.length === 0) {
    return null;
  }

  if (!open) {
    return (
      <Button size="sm" className="w-fit" onClick={() => setOpen(true)}>
        {t('admin:electionResult.recordTheResult')}
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (elected.length > election.seats) {
          setError(
            adminT()('admin:governanceErrors30i.onlySeats', {
              count: election.seats,
            }),
          );
          return;
        }
        if (!termStart) {
          setError(adminT()('admin:governanceErrors30i.termsStartDay'));
          return;
        }
        setBusy(true);
        setError(null);
        void recordElectionResult(election.id, {
          electedUserIds: elected,
          termStart,
          ...(termEnd ? { termEnd } : {}),
        }).then((result) => {
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setOpen(false);
          onRecorded();
        });
      }}
    >
      <p className="text-xs font-semibold">
        {t('admin:electionResult.elected')}
      </p>
      <ul className="flex flex-col gap-1.5">
        {standing.map((candidate) => (
          <li key={candidate.id} className="flex items-center gap-2 text-sm">
            <Toggle
              label={t('admin:electionResultFormLabels.electedDisplayname', {
                displayName: candidate.displayName,
              })}
              checked={elected.includes(candidate.userId)}
              onChange={(checked) =>
                setElected((current) =>
                  checked
                    ? [...current, candidate.userId]
                    : current.filter((id) => id !== candidate.userId),
                )
              }
            />
            {candidate.displayName}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Input
          label={t('admin:electionResult.termsStart')}
          type="date"
          value={termStart}
          onChange={(e) => setTermStart(e.target.value)}
        />
        <Input
          label={t('admin:electionResult.termsEndOptional')}
          type="date"
          value={termEnd}
          onChange={(e) => setTermEnd(e.target.value)}
        />
      </div>
      <p className="text-foreground-secondary text-xs">
        {t('admin:electionResult.eachElectedMemberGetsA')}
      </p>
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {t('admin:electionResult.recordResult')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          {t('admin:electionResult.cancel')}
        </Button>
      </div>
    </form>
  );
}
