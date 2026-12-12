import { PlusIcon, Trash2Icon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input } from '@tahti-player/ui';

export type EventLineupDraft = { name: string; url: string };

export const EVENT_LINEUP_MAX = 40;

/** Lineup rows for the event form: a name and an optional link to the
 * artist's own page. Names that are one Tahti artist get linked to their
 * profile by the API on save. */
export function EventLineupField({
  value,
  onChange,
}: {
  value: EventLineupDraft[];
  onChange: (next: EventLineupDraft[]) => void;
}) {
  const { t } = useTranslation('web');
  const update = (index: number, patch: Partial<EventLineupDraft>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  return (
    <fieldset className="flex flex-col gap-2" data-testid="event-lineup-field">
      <legend className="text-sm font-semibold">
        {t('eventCreate.lineup')}
      </legend>
      <p className="text-foreground-secondary text-xs">
        {t('eventCreate.lineupHint')}
      </p>
      {value.map((row, index) => (
        <div
          key={index}
          className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <Input
            label={t('eventCreate.lineupName')}
            value={row.name}
            maxLength={80}
            onChange={(event) => update(index, { name: event.target.value })}
          />
          <Input
            inputMode="url"
            autoCapitalize="none"
            label={t('eventCreate.lineupLink')}
            placeholder="https://"
            value={row.url}
            onChange={(event) => update(index, { url: event.target.value })}
          />
          <Button
            type="button"
            size="icon-sm"
            variant="text"
            aria-label={t('eventCreate.lineupRemove', {
              name: row.name || index + 1,
            })}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2Icon size={15} aria-hidden />
          </Button>
        </div>
      ))}
      {value.length < EVENT_LINEUP_MAX ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="self-start"
          onClick={() => onChange([...value, { name: '', url: '' }])}
        >
          <PlusIcon size={15} aria-hidden className="mr-1" />
          {t('eventCreate.lineupAdd')}
        </Button>
      ) : null}
    </fieldset>
  );
}

/** Rows ready to send: names trimmed, empty rows dropped, links only when
 * they look like web addresses. */
export function lineupForApi(
  rows: EventLineupDraft[],
): Array<{ name: string; url: string | null }> {
  return rows
    .map((row) => ({ name: row.name.trim(), url: row.url.trim() }))
    .filter((row) => row.name)
    .map((row) => ({
      name: row.name,
      url: /^https?:\/\//i.test(row.url) ? row.url : null,
    }));
}
