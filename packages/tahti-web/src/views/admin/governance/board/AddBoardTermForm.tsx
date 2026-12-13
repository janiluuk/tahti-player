import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Button, InlineError, Input, Select } from '@tahti-player/ui';

import { createAdminBoardTerm } from '../../../../api/admin/admin-governance-board';
import {
  BOARD_ROLE_LABEL_KEYS,
  type GovernanceBoardRole,
} from '../../../../api/governance-board';
import { adminT } from '../../../../lib/webT';
import { MemberPicker, type PickedMember } from './MemberPicker';

export function boardRoleOptions(
  t: TFunction<readonly ['web', 'admin', 'governance']>,
) {
  return (Object.keys(BOARD_ROLE_LABEL_KEYS) as GovernanceBoardRole[]).map(
    (id) => ({ id, label: t(BOARD_ROLE_LABEL_KEYS[id]) }),
  );
}

export function AddBoardTermForm({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: () => void;
}) {
  const { t } = useTranslation(['web', 'admin', 'governance']);
  const [member, setMember] = useState<PickedMember | null>(null);
  const [role, setRole] = useState<GovernanceBoardRole>('MEMBER');
  const [termStart, setTermStart] = useState('');
  const [termEnd, setTermEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!member || !termStart) {
          setError(adminT()('admin:governanceErrors30i.memberAndStart'));
          return;
        }
        setBusy(true);
        setError(null);
        void createAdminBoardTerm({
          userId: member.id,
          displayName: member.displayName,
          role,
          termStart,
          ...(termEnd ? { termEnd } : {}),
        }).then((result) => {
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onClose();
          setMember(null);
          setTermStart('');
          setTermEnd('');
          onAdded();
        });
      }}
    >
      <MemberPicker
        label={t('admin:addBoardTerm.member')}
        value={member}
        onChange={setMember}
      />
      <Select
        label={t('admin:addBoardTerm.role')}
        value={role}
        onValueChange={(value) => setRole(value as GovernanceBoardRole)}
        options={boardRoleOptions(t)}
      />
      <div className="flex flex-wrap gap-2">
        <Input
          label={t('admin:addBoardTerm.termStarts')}
          type="date"
          value={termStart}
          onChange={(e) => setTermStart(e.target.value)}
        />
        <Input
          label={t('admin:addBoardTerm.termEndsOptional')}
          type="date"
          value={termEnd}
          onChange={(e) => setTermEnd(e.target.value)}
        />
      </div>
      {error ? <InlineError>{error}</InlineError> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {t('admin:addBoardTerm.saveTerm')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => onClose()}
        >
          {t('admin:addBoardTerm.cancel')}
        </Button>
      </div>
    </form>
  );
}
