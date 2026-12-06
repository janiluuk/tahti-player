import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input } from '@tahti-player/ui';

import {
  endAdminBoardTerm,
  type AdminBoardTerm,
} from '../../../../api/admin/admin-governance-board';
import { adminT } from '../../../../lib/webT';

/** End a serving or future term early (resignation, removal, …). */
export function EndBoardTermForm({
  term,
  onEnded,
}: {
  term: AdminBoardTerm;
  onEnded: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [open, setOpen] = useState(false);
  const [termEnd, setTermEnd] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button
        size="sm"
        variant="secondary"
        className="w-fit"
        aria-label={t('admin:endBoardTermFormLabels.endTermEarlyDisplayname', {
          displayName: term.displayName,
        })}
        onClick={() => setOpen(true)}
      >
        {t('admin:endBoardTerm.endTermEarly')}
      </Button>
    );
  }

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!termEnd) {
          setError(adminT()('admin:governanceErrors30i.termEndDay'));
          return;
        }
        setBusy(true);
        setError(null);
        void endAdminBoardTerm(term.id, termEnd, reason).then((result) => {
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setOpen(false);
          onEnded();
        });
      }}
    >
      <Input
        label={t('admin:endBoardTerm.termEndsOn')}
        type="date"
        value={termEnd}
        onChange={(e) => setTermEnd(e.target.value)}
      />
      <Input
        label={t('admin:endBoardTerm.whyOptional')}
        value={reason}
        maxLength={500}
        onChange={(e) => setReason(e.target.value)}
      />
      <Button type="submit" size="sm" intent="danger" disabled={busy}>
        {t('admin:endBoardTerm.endTerm')}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => setOpen(false)}
      >
        {t('admin:endBoardTerm.cancel')}
      </Button>
      {error ? (
        <InlineError textSize="xs" className="w-full">
          {error}
        </InlineError>
      ) : null}
    </form>
  );
}
