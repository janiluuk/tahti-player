import { useId, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input, Textarea, Toggle } from '@tahti-player/ui';

import {
  correctMotionResult,
  type MotionTally,
} from '../../api/governance-motion-certificate';
import { webT } from '../../lib/webT';

const FIELDS: Array<{ key: keyof MotionTally; label: string }> = [
  {
    key: 'YES',
    get label() {
      return webT()('strings50n.voteYes');
    },
  },
  {
    key: 'NO',
    get label() {
      return webT()('strings50n.voteNo');
    },
  },
  {
    key: 'ABSTAIN',
    get label() {
      return webT()('strings50n.voteAbstain');
    },
  },
];

/** Board only: append a correction to the result (a note, and optionally a
 * corrected count). The original certificate stays as it was. */
export function MotionResultCorrectionForm({
  motionId,
  current,
  onCorrected,
}: {
  motionId: string;
  current: MotionTally;
  onCorrected: () => void;
}) {
  const { t } = useTranslation(['web', 'governance']);
  const noteId = useId();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [withCount, setWithCount] = useState(false);
  const [tally, setTally] = useState<Record<keyof MotionTally, string>>({
    YES: String(current.YES),
    NO: String(current.NO),
    ABSTAIN: String(current.ABSTAIN),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button
        size="sm"
        variant="secondary"
        className="w-fit"
        onClick={() => setOpen(true)}
      >
        {t('governance:motionCorrection.correctTheResult')}
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        let corrected: MotionTally | undefined;
        if (withCount) {
          const values = FIELDS.map(({ key }) => Number(tally[key]));
          if (values.some((v) => !Number.isInteger(v) || v < 0)) {
            setError(t('formErrors30i.wholeCounts'));
            return;
          }
          corrected = { YES: values[0]!, NO: values[1]!, ABSTAIN: values[2]! };
        }
        setBusy(true);
        setError(null);
        void correctMotionResult(motionId, {
          note,
          ...(corrected ? { tally: corrected } : {}),
        }).then((result) => {
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setOpen(false);
          setNote('');
          onCorrected();
        });
      }}
    >
      <Textarea
        submitOnModEnter
        id={noteId}
        label={t('governance:motionCorrection.whatIsBeingCorrected')}
        rows={2}
        value={note}
        maxLength={2000}
        onChange={(e) => setNote(e.target.value)}
      />
      <Toggle
        label={t('governance:motionCorrection.correctTheCountToo')}
        showLabel
        checked={withCount}
        onChange={setWithCount}
      />
      {withCount ? (
        <div className="flex flex-wrap gap-2">
          {FIELDS.map(({ key, label }) => (
            <Input
              key={key}
              label={label}
              inputMode="numeric"
              value={tally[key]}
              onChange={(e) => setTally({ ...tally, [key]: e.target.value })}
            />
          ))}
        </div>
      ) : null}
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !note.trim()}>
          {t('governance:motionCorrection.addCorrection')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          {t('governance:motionCorrection.cancel')}
        </Button>
      </div>
    </form>
  );
}
