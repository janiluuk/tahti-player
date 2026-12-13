import { PencilLineIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { Badge, Button, InlineError, Select, Textarea } from '@tahti-player/ui';

import {
  CORRECTION_DETAILS_MAX,
  CORRECTION_DETAILS_MIN,
  CORRECTION_SUBJECT_LABEL_KEYS,
  fetchMyCorrections,
  requestCorrection,
  withdrawCorrection,
  type CorrectionState,
  type CorrectionSubject,
  type GovernanceCorrection,
} from '../../api/governance-corrections';
import { ConfirmDialog } from '../ConfirmDialog';
import { ListingDate } from '../ListingDate';
import { PageError } from '../PageStates';
import { GovernancePanel } from './GovernancePanel';

const STATE_LABELS: Record<
  CorrectionState,
  {
    labelKey: ParseKeys<['web', 'governance']>;
    color: 'yellow' | 'green' | 'red' | 'secondary';
  }
> = {
  OPEN: {
    labelKey: 'governance:correctionsPanelBatch35.waitingForTheBoard',
    color: 'yellow',
  },
  ACCEPTED: {
    labelKey: 'governance:correctionsQueuePanelMore.accepted',
    color: 'green',
  },
  REJECTED: {
    labelKey: 'governance:correctionsQueuePanelMore.rejected',
    color: 'red',
  },
  WITHDRAWN: {
    labelKey: 'governance:correctionsQueuePanelMore.withdrawn',
    color: 'secondary',
  },
};

function CorrectionItem({
  correction,
  onChanged,
}: {
  correction: GovernanceCorrection;
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'governance']);
  const state = STATE_LABELS[correction.state];
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withdraw = () => {
    setConfirming(false);
    setBusy(true);
    setError(null);
    void withdrawCorrection(correction.id).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onChanged();
    });
  };

  return (
    <li className="flex flex-col gap-1 py-2 text-sm first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">
          {t(CORRECTION_SUBJECT_LABEL_KEYS[correction.subject])}
        </span>
        <Badge variant="pill" color={state.color}>
          {t(state.labelKey)}
        </Badge>
      </div>
      <p className="text-foreground-secondary text-xs">
        {t('governance:correctionsPanel.sent')}{' '}
        <ListingDate value={correction.createdAt} />
      </p>
      <p className="whitespace-pre-line">{correction.details}</p>
      {correction.resolutionNote ? (
        <p className="text-foreground-secondary text-xs">
          {t('governance:correctionsPanelBatch35.boardsAnswer', {
            note: correction.resolutionNote,
          })}
        </p>
      ) : null}
      {correction.state === 'OPEN' ? (
        <Button
          size="sm"
          variant="secondary"
          className="w-fit"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          {t('governance:correctionsPanel.withdrawRequest')}
        </Button>
      ) : null}
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
      <ConfirmDialog
        destructive
        isOpen={confirming}
        title={t('governance:correctionsPanel.withdrawThisRequest')}
        description={t('governance:correctionsPanel.theBoardWillNotAnswer')}
        confirmLabel={t('governance:correctionsPanel.withdraw')}
        onCancel={() => setConfirming(false)}
        onConfirm={withdraw}
      />
    </li>
  );
}

/** Ask the board to correct your member-register data or a governance
 * record, and follow its answer (/api/v1/governance/corrections). */
export function CorrectionsPanel() {
  const { t } = useTranslation(['web', 'governance']);
  const [corrections, setCorrections] = useState<GovernanceCorrection[] | null>(
    null,
  );
  const [subject, setSubject] = useState<CorrectionSubject>('MEMBER_REGISTER');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await fetchMyCorrections();
    setCorrections(result.data);
    setLoadError(
      result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
    );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tooShort = details.trim().length < CORRECTION_DETAILS_MIN;

  return (
    <GovernancePanel
      title={t('governance:correctionsPanel.requestACorrection')}
      icon={PencilLineIcon}
    >
      <p className="text-foreground-secondary text-sm">
        {t('governance:correctionsPanel.somethingWrongInYourMember')}
      </p>
      {sent ? (
        <p role="status" className="text-xs">
          {t('governance:correctionsPanel.sentTheBoardWillAnswer')}
        </p>
      ) : null}
      {!formOpen ? (
        <Button
          size="sm"
          variant="secondary"
          className="w-fit"
          onClick={() => {
            setSent(false);
            setFormOpen(true);
          }}
          data-testid="corrections-open"
        >
          {t('governance:correctionsPanel.requestACorrection')}
        </Button>
      ) : (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (tooShort) {
              setError(t('governance:correctionsPanelBatch35.sayWhatIsWrong'));
              return;
            }
            setBusy(true);
            setError(null);
            setSent(false);
            void requestCorrection({ subject, details }).then((result) => {
              setBusy(false);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setDetails('');
              setSent(true);
              setFormOpen(false);
              void load();
            });
          }}
        >
          <Select
            label={t('governance:correctionsPanel.whatNeedsCorrecting')}
            value={subject}
            onValueChange={(value) => setSubject(value as CorrectionSubject)}
            options={(
              Object.keys(CORRECTION_SUBJECT_LABEL_KEYS) as CorrectionSubject[]
            ).map((id) => ({
              id,
              label: t(CORRECTION_SUBJECT_LABEL_KEYS[id]),
            }))}
          />
          <Textarea
            submitOnModEnter
            label={t('governance:correctionsPanel.whatIsWrongAndWhat')}
            rows={3}
            value={details}
            maxLength={CORRECTION_DETAILS_MAX}
            onChange={(e) => setDetails(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" className="w-fit" disabled={busy}>
              {busy
                ? t('governance:correctionsPanelStates.sending')
                : t('governance:correctionsPanelStates.sendToTheBoard')}
            </Button>
            <Button
              size="sm"
              variant="text"
              className="w-fit"
              onClick={() => setFormOpen(false)}
            >
              {t('actions.cancel')}
            </Button>
          </div>
          {error ? <InlineError textSize="xs">{error}</InlineError> : null}
        </form>
      )}
      {corrections && corrections.length > 0 ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold">
            {t('governance:correctionsPanel.yourRequests')}
          </h3>
          <ul className="divide-border divide-y">
            {corrections.map((correction) => (
              <CorrectionItem
                key={correction.id}
                correction={correction}
                onChanged={() => void load()}
              />
            ))}
          </ul>
        </div>
      ) : loadError ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourRequests')}
          description={loadError}
          onRetry={() => void load()}
        />
      ) : null}
    </GovernancePanel>
  );
}
