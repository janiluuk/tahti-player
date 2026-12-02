import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  InlineError,
  InlineLoader,
  Input,
  Textarea,
  Toggle,
} from '@tahti-player/ui';

import {
  declareAdminGovernanceConflict,
  fetchAdminGovernanceConflicts,
  fetchAdminGovernanceNoticeDeliveries,
  removeAdminGovernanceConflict,
  type GovernanceConflictDeclaration,
  type GovernanceNoticeDelivery,
} from '../../../../api/admin';
import { ConfirmDialog } from '../../../../components/ConfirmDialog';
import { ListingDate } from '../../../../components/ListingDate';
import { PageEmpty } from '../../../../components/PageStates';

export function CollapsibleRecord({
  label,
  open,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="border-border mt-2 rounded-md border">
      <Button
        type="button"
        variant="text"
        size="flexible"
        aria-expanded={open}
        className="text-foreground-secondary hover:text-foreground flex w-full items-center justify-between gap-1.5 px-3 py-2 text-xs"
        onClick={onToggle}
      >
        <span>{label}</span>
        {open ? (
          <ChevronUpIcon size={14} aria-hidden />
        ) : (
          <ChevronDownIcon size={14} aria-hidden />
        )}
      </Button>
      {open ? (
        <div className="border-border border-t p-3">{children}</div>
      ) : null}
    </div>
  );
}

export function ConflictsPanel({ meetingId }: { meetingId: string }) {
  const { t } = useTranslation(['web', 'admin']);

  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState<
    GovernanceConflictDeclaration[] | null
  >(null);
  const [name, setName] = useState('');
  const [matter, setMatter] = useState('');
  const [recused, setRecused] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] =
    useState<GovernanceConflictDeclaration | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setRecords(null);
    void fetchAdminGovernanceConflicts(meetingId).then((result) => {
      if (!result.ok) {
        setError(result.error);
        setRecords([]);
        return;
      }
      setRecords(result.data);
    });
  }, [open, meetingId]);

  return (
    <CollapsibleRecord
      label={
        records
          ? t('admin:meetingRecordPanelsBatch33.conflictsCount', {
              count: records.length,
            })
          : t('admin:meetingRecordPanelsBatch33.conflicts')
      }
      open={open}
      onToggle={() => setOpen((value) => !value)}
    >
      {records === null ? (
        <InlineLoader
          label={t('admin:meetingRecordPanels.loading')}
          textSize="xs"
        />
      ) : records.length === 0 ? (
        <PageEmpty
          title={t('admin:empties.noConflictsDeclaredForThisMeeting')}
        />
      ) : (
        <ul className="divide-border mb-3 divide-y text-sm">
          {records.map((record) => (
            <li key={record.id} className="flex flex-col gap-0.5 py-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{record.displayName}</span>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant="pill"
                    color={record.recused ? 'yellow' : 'secondary'}
                  >
                    {record.recused
                      ? t('admin:meetingRecordPanelsStates.recused')
                      : t('admin:meetingRecordPanelsStates.tookPart')}
                  </Badge>
                  <Button
                    size="xs"
                    variant="secondary"
                    aria-label={t(
                      'admin:meetingRecordPanelsLabels.removeDeclarationDisplayname',
                      { displayName: record.displayName },
                    )}
                    onClick={() => setPendingRemove(record)}
                  >
                    {t('admin:meetingRecordPanels.remove')}
                  </Button>
                </div>
              </div>
              <p className="text-foreground-secondary text-xs">
                {record.matter}
              </p>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSaving(true);
          setError(null);
          void declareAdminGovernanceConflict(meetingId, {
            displayName: name,
            matter,
            recused,
          }).then((result) => {
            setSaving(false);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setRecords((current) => [...(current ?? []), result.data]);
            setName('');
            setMatter('');
            setRecused(true);
          });
        }}
      >
        <Input
          autoComplete="off"
          label={t('admin:meetingRecordPanels.memberName')}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Textarea
          submitOnModEnter
          label={t('admin:meetingRecordPanels.matter')}
          value={matter}
          rows={2}
          maxLength={2000}
          onChange={(event) => setMatter(event.target.value)}
        />
        <Toggle
          label={t('admin:meetingRecordPanels.steppedOutOfTheDecision')}
          checked={recused}
          onChange={setRecused}
        />
        {error ? <InlineError textSize="xs">{error}</InlineError> : null}
        <div>
          <Button
            size="sm"
            disabled={saving || !name.trim() || !matter.trim()}
            type="submit"
          >
            {saving
              ? t('admin:meetingRecordPanelsStates.recording')
              : t('admin:meetingRecordPanelsStates.recordDeclaration')}
          </Button>
        </div>
      </form>
      <ConfirmDialog
        destructive
        isOpen={pendingRemove !== null}
        title={
          pendingRemove
            ? t('admin:governanceConfirm.removeDeclarationTitleNamed', {
                name: pendingRemove.displayName,
              })
            : t('admin:governanceConfirm.removeDeclarationTitle')
        }
        description={t('admin:governanceConfirm.removeDeclarationDescription')}
        confirmLabel={t('actions.remove')}
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => {
          const record = pendingRemove;
          if (!record) {
            return;
          }
          setPendingRemove(null);
          setError(null);
          void removeAdminGovernanceConflict(record.id).then((result) => {
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setRecords((current) =>
              (current ?? []).filter((item) => item.id !== record.id),
            );
          });
        }}
      />
    </CollapsibleRecord>
  );
}

export function NoticeDeliveriesPanel({ meetingId }: { meetingId: string }) {
  const { t } = useTranslation(['web', 'admin']);
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState<GovernanceNoticeDelivery[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setRecords(null);
    setError(null);
    void fetchAdminGovernanceNoticeDeliveries(meetingId).then((result) => {
      if (!result.ok) {
        setError(result.error);
        setRecords([]);
        return;
      }
      setRecords(result.data);
    });
  }, [open, meetingId]);

  const bounced = records?.filter((record) => record.bouncedAt).length ?? 0;

  return (
    <CollapsibleRecord
      label={
        !records
          ? t('admin:meetingRecordPanelsBatch33.notices')
          : bounced
            ? t('admin:meetingRecordPanelsBatch33.noticesSentBounced', {
                sent: records.length,
                bounced,
              })
            : t('admin:meetingRecordPanelsBatch33.noticesSent', {
                sent: records.length,
              })
      }
      open={open}
      onToggle={() => setOpen((value) => !value)}
    >
      {error ? (
        <InlineError textSize="xs">{error}</InlineError>
      ) : records === null ? (
        <InlineLoader
          label={t('admin:meetingRecordPanels.loading')}
          textSize="xs"
        />
      ) : records.length === 0 ? (
        <PageEmpty title={t('admin:empties.noMeetingNoticeHasBeenSent')} />
      ) : (
        <ul className="divide-border divide-y text-sm">
          {records.map((record) => (
            <li
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-2 py-1.5"
            >
              <div className="min-w-0">
                <div className="font-medium">
                  {record.displayName && !record.displayName.includes('@')
                    ? record.displayName
                    : t('admin:meetingRecordPanelsBatch33.unnamedMember')}
                </div>
                <div className="text-foreground-secondary text-xs">
                  {record.email} ·{' '}
                  {t('admin:meetingRecordPanelsBatch33.sentOn')}{' '}
                  <ListingDate value={record.sentAt} />
                </div>
              </div>
              {record.bouncedAt ? (
                <Badge variant="pill" color="red">
                  {t('admin:meetingRecordPanels.bounced')}
                </Badge>
              ) : (
                <Badge variant="pill" color="green">
                  {t('admin:meetingRecordPanels.sent')}
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </CollapsibleRecord>
  );
}
