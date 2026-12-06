import { PlusIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, InlineLoader, Input } from '@tahti-player/ui';

import {
  createAdminAgendaItem,
  fetchAdminAgendaItems,
  movedAgendaIds,
  reorderAdminAgendaItems,
  type GovernanceAgendaItem,
} from '../../../../api/admin/admin-governance-agenda';
import { PageEmpty, PageError } from '../../../../components/PageStates';
import { AgendaItemRow } from './AgendaItemRow';
import { CollapsibleRecord } from './MeetingRecordPanels';

/** A meeting's agenda as numbered items the minutes can record an outcome
 * for (GET /api/admin/governance/meetings/:id/agenda-items). */
export function AgendaItemsPanel({ meetingId }: { meetingId: string }) {
  const { t } = useTranslation(['web', 'admin']);
  const [open, setOpen] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<GovernanceAgendaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const result = await fetchAdminAgendaItems(meetingId);
    if (!result.ok) {
      setLoadError(result.error);
      setItems([]);
      return;
    }
    setLoadError(null);
    setError(null);
    setItems(result.data);
  }, [meetingId]);

  const move = (index: number, step: -1 | 1) => {
    if (!items) {
      return;
    }
    const ids = movedAgendaIds(items, index, step);
    if (!ids) {
      return;
    }
    setError(null);
    void reorderAdminAgendaItems(meetingId, ids).then((result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      void load();
    });
  };

  useEffect(() => {
    if (open) {
      setItems(null);
      void load();
    }
  }, [open, load]);

  return (
    <CollapsibleRecord
      label={
        items
          ? t('admin:adminBatch30i.agendaItemsCount', { count: items.length })
          : t('admin:adminBatch30i.agendaItems')
      }
      open={open}
      onToggle={() => setOpen((value) => !value)}
    >
      {items === null ? (
        <InlineLoader
          label={t('admin:agendaItemsPanel.loading')}
          textSize="xs"
        />
      ) : loadError && items.length === 0 ? (
        <PageError
          title={t('admin:loadErrors.couldNotLoadAgendaItems')}
          description={loadError}
          onRetry={() => {
            setItems(null);
            void load();
          }}
        />
      ) : items.length === 0 ? (
        <PageEmpty
          title={t('admin:empties.noAgendaItemsYet')}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => titleInputRef.current?.focus()}
            >
              <PlusIcon size={16} aria-hidden />
              {t('admin:emptyActions.addAgendaItem')}
            </Button>
          }
        />
      ) : (
        <ol className="flex flex-col gap-2 text-sm">
          {items.map((item, index) => (
            <AgendaItemRow
              key={item.id}
              item={item}
              onChanged={() => void load()}
              onMoveUp={index > 0 ? () => move(index, -1) : undefined}
              onMoveDown={
                index < items.length - 1 ? () => move(index, 1) : undefined
              }
            />
          ))}
        </ol>
      )}
      <form
        className="mt-3 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSaving(true);
          setError(null);
          void createAdminAgendaItem(meetingId, { title, description }).then(
            (result) => {
              setSaving(false);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setTitle('');
              setDescription('');
              void load();
            },
          );
        }}
      >
        <Input
          ref={titleInputRef}
          label={t('admin:agendaItemsPanel.newItem')}
          value={title}
          maxLength={300}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Input
          label={t('admin:agendaItemsPanel.descriptionOptional')}
          value={description}
          maxLength={5000}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div>
          <Button type="submit" size="sm" disabled={saving || !title.trim()}>
            {saving
              ? t('admin:agendaItemsPanelStates.adding')
              : t('admin:agendaItemsPanelStates.addToTheAgenda')}
          </Button>
        </div>
      </form>
      {error ? (
        <InlineError textSize="xs" className="mt-2">
          {error}
        </InlineError>
      ) : null}
    </CollapsibleRecord>
  );
}
