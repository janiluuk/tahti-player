import {
  CalendarClockIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  Input,
  Select,
  Textarea,
  Tooltip,
} from '@tahti-player/ui';

import {
  fetchAdminRadioRotation,
  type AdminRadioRotationItem,
} from '../../api/admin/admin-radio';
import {
  deleteAdminRadioShow,
  fetchAdminRadioShows,
  saveAdminRadioShow,
  type AdminRadioShow,
  type AdminRadioShowInput,
  type RadioShowSlot,
} from '../../api/radio-shows';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

const EMPTY_DRAFT: AdminRadioShowInput = {
  name: '',
  description: null,
  coverUrl: null,
  soundIds: [],
  genres: [],
  tags: [],
  bpmMin: null,
  bpmMax: null,
  slots: [{ dayOfWeek: 4, startMinute: 20 * 60, durationMinutes: 120 }],
};

export function minuteToClock(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function clockToMinute(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h < 24 && m < 60 ? h * 60 + m : null;
}

export function parseGenres(value: string): string[] {
  return [
    ...new Set(
      value
        .split(',')
        .map((genre) => genre.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

export function parseBpm(value: string): number | null | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const bpm = Number(trimmed);
  return Number.isInteger(bpm) && bpm >= 20 && bpm <= 300 ? bpm : undefined;
}

/** Admin → Radio → Shows: named Tahti Radio shows that air hand-picked
 * tracks and genres in weekly time slots (Helsinki time). */
export function RadioShowsPanel() {
  const { t } = useTranslation(['admin', 'web']);
  const [shows, setShows] = useState<AdminRadioShow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rotation, setRotation] = useState<AdminRadioRotationItem[]>([]);
  const [editing, setEditing] = useState<{
    id?: string;
    draft: AdminRadioShowInput;
    genresText: string;
    tagsText: string;
    bpmMinText: string;
    bpmMaxText: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<AdminRadioShow | null>(null);

  const load = useCallback(() => {
    void fetchAdminRadioShows().then(({ data, meta }) => {
      setShows(data);
      setLoadError(meta.source === 'api' ? (meta.reason ?? null) : null);
    });
  }, []);

  useEffect(() => {
    load();
    void fetchAdminRadioRotation().then(({ data }) => setRotation(data));
  }, [load]);

  const dayOptions = useMemo(
    () =>
      DAY_KEYS.map((key, index) => ({
        id: String(index),
        label: t(`admin:radioShows.days.${key}`),
      })),
    [t],
  );

  const openEditor = (show?: AdminRadioShow) => {
    setSaveError(null);
    setEditing(
      show
        ? {
            id: show.id,
            draft: {
              name: show.name,
              description: show.description,
              coverUrl: show.coverUrl,
              soundIds: show.soundIds,
              genres: show.genres,
              tags: show.tags,
              bpmMin: show.bpmMin,
              bpmMax: show.bpmMax,
              slots: show.slots,
            },
            genresText: show.genres.join(', '),
            tagsText: show.tags.join(', '),
            bpmMinText: show.bpmMin == null ? '' : String(show.bpmMin),
            bpmMaxText: show.bpmMax == null ? '' : String(show.bpmMax),
          }
        : {
            draft: EMPTY_DRAFT,
            genresText: '',
            tagsText: '',
            bpmMinText: '',
            bpmMaxText: '',
          },
    );
  };

  const patchDraft = (patch: Partial<AdminRadioShowInput>) =>
    setEditing((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );

  const patchSlot = (index: number, patch: Partial<RadioShowSlot>) =>
    setEditing((current) =>
      current
        ? {
            ...current,
            draft: {
              ...current.draft,
              slots: current.draft.slots.map((slot, i) =>
                i === index ? { ...slot, ...patch } : slot,
              ),
            },
          }
        : current,
    );

  const save = () => {
    if (!editing) {
      return;
    }
    const bpmMin = parseBpm(editing.bpmMinText);
    const bpmMax = parseBpm(editing.bpmMaxText);
    const draft = {
      ...editing.draft,
      name: editing.draft.name.trim(),
      description: editing.draft.description?.trim() || null,
      coverUrl: editing.draft.coverUrl?.trim() || null,
      genres: parseGenres(editing.genresText),
      tags: parseGenres(editing.tagsText),
    };
    if (!draft.name) {
      setSaveError(t('admin:radioShows.nameRequired'));
      return;
    }
    if (
      bpmMin === undefined ||
      bpmMax === undefined ||
      (bpmMin != null && bpmMax != null && bpmMin > bpmMax)
    ) {
      setSaveError(t('admin:radioShows.bpmInvalid'));
      return;
    }
    setSaving(true);
    void saveAdminRadioShow({ ...draft, bpmMin, bpmMax }, editing.id).then(
      (result) => {
        setSaving(false);
        if (!result.ok) {
          setSaveError(result.error);
          return;
        }
        setEditing(null);
        load();
      },
    );
  };

  const slotLabel = (slot: RadioShowSlot) =>
    t('admin:radioShows.slotSummary', {
      day: t(`admin:radioShows.days.${DAY_KEYS[slot.dayOfWeek] ?? 'mon'}`),
      start: minuteToClock(slot.startMinute),
      end: minuteToClock((slot.startMinute + slot.durationMinutes) % 1440),
    });

  return (
    <StudioPanel
      title={t('admin:radioShows.title')}
      description={t('admin:radioShows.description')}
      action={
        <Button
          size="sm"
          onClick={() => openEditor()}
          data-testid="radio-show-new"
        >
          <PlusIcon size={14} aria-hidden />
          {t('admin:radioShows.newShow')}
        </Button>
      }
    >
      {loadError ? (
        <PageError
          title={t('admin:radioShows.loadFailed')}
          description={loadError}
          onRetry={load}
        />
      ) : !shows ? (
        <PageLoading label={t('admin:radioShows.loading')} />
      ) : shows.length === 0 ? (
        <PageEmpty
          icon="radio"
          title={t('admin:radioShows.emptyTitle')}
          description={t('admin:radioShows.emptyDescription')}
        />
      ) : (
        <ul className="divide-border divide-y" data-testid="radio-shows-list">
          {shows.map((show) => (
            <li
              key={show.id}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
            >
              <CalendarClockIcon
                size={18}
                aria-hidden
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold">{show.name}</p>
                <p className="text-foreground-secondary text-xs">
                  {show.slots.length > 0
                    ? show.slots.map(slotLabel).join(' · ')
                    : t('admin:radioShows.noSlots')}
                </p>
                <p className="text-foreground-secondary text-xs">
                  {t('admin:radioShows.contentSummary', {
                    count: show.tracks.length,
                    genres: show.genres.join(', ') || '—',
                  })}
                </p>
                {show.tags.length > 0 ||
                show.bpmMin != null ||
                show.bpmMax != null ? (
                  <p className="text-foreground-secondary text-xs">
                    {t('admin:radioShows.rulesSummary', {
                      tags: show.tags.join(', ') || '—',
                      bpm: `${show.bpmMin ?? '…'}–${show.bpmMax ?? '…'}`,
                    })}
                  </p>
                ) : null}
              </div>
              <Tooltip content={t('admin:radioShows.edit')} side="top">
                <Button
                  size="icon-sm"
                  variant="secondary"
                  aria-label={t('admin:radioShows.editShow', {
                    name: show.name,
                  })}
                  onClick={() => openEditor(show)}
                >
                  <PencilIcon size={14} aria-hidden />
                </Button>
              </Tooltip>
              <Tooltip content={t('admin:radioShows.delete')} side="top">
                <Button
                  size="icon-sm"
                  variant="secondary"
                  aria-label={t('admin:radioShows.deleteShow', {
                    name: show.name,
                  })}
                  onClick={() => setRemoving(show)}
                >
                  <Trash2Icon
                    size={14}
                    aria-hidden
                    className="text-accent-red-strong"
                  />
                </Button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={
          editing?.id
            ? t('admin:radioShows.editTitle')
            : t('admin:radioShows.newShow')
        }
        description={t('admin:radioShows.editorDescription')}
        actions={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              {t('web:actions.cancel')}
            </Button>
            <Button
              onClick={save}
              disabled={saving}
              data-testid="radio-show-save"
            >
              {t('admin:radioShows.save')}
            </Button>
          </>
        }
      >
        {editing ? (
          <div className="flex flex-col gap-4">
            {saveError ? <Alert tone="error">{saveError}</Alert> : null}
            <Input
              autoComplete="off"
              label={t('admin:radioShows.name')}
              value={editing.draft.name}
              placeholder="Mitä täällä tapahtuu"
              onChange={(event) => patchDraft({ name: event.target.value })}
            />
            <Textarea
              label={t('admin:radioShows.showDescription')}
              rows={2}
              value={editing.draft.description ?? ''}
              onChange={(event) =>
                patchDraft({ description: event.target.value })
              }
            />
            <Input
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              label={t('admin:radioShows.coverUrl')}
              value={editing.draft.coverUrl ?? ''}
              placeholder="https://"
              onChange={(event) => patchDraft({ coverUrl: event.target.value })}
            />
            <Input
              label={t('admin:radioShows.genres')}
              description={t('admin:radioShows.genresHelp')}
              value={editing.genresText}
              placeholder="ambient, jazz"
              onChange={(event) =>
                setEditing({ ...editing, genresText: event.target.value })
              }
            />
            <Input
              label={t('admin:radioShows.tags')}
              description={t('admin:radioShows.tagsHelp')}
              value={editing.tagsText}
              placeholder="night, chill"
              onChange={(event) =>
                setEditing({ ...editing, tagsText: event.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                inputMode="numeric"
                label={t('admin:radioShows.bpmMin')}
                value={editing.bpmMinText}
                placeholder="90"
                onChange={(event) =>
                  setEditing({ ...editing, bpmMinText: event.target.value })
                }
              />
              <Input
                inputMode="numeric"
                label={t('admin:radioShows.bpmMax')}
                value={editing.bpmMaxText}
                placeholder="130"
                onChange={(event) =>
                  setEditing({ ...editing, bpmMaxText: event.target.value })
                }
              />
            </div>
            <p className="text-foreground-secondary -mt-2 text-xs">
              {t('admin:radioShows.bpmHelp')}
            </p>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">
                {t('admin:radioShows.slots')}
              </legend>
              {editing.draft.slots.map((slot, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2"
                  data-testid="radio-show-slot"
                >
                  <Select
                    label={t('admin:radioShows.day')}
                    value={String(slot.dayOfWeek)}
                    onValueChange={(value) =>
                      patchSlot(index, { dayOfWeek: Number(value) })
                    }
                    options={dayOptions}
                  />
                  <Input
                    type="time"
                    label={t('admin:radioShows.start')}
                    value={minuteToClock(slot.startMinute)}
                    onChange={(event) => {
                      const minute = clockToMinute(event.target.value);
                      if (minute !== null) {
                        patchSlot(index, { startMinute: minute });
                      }
                    }}
                  />
                  <Input
                    type="number"
                    min={15}
                    max={720}
                    step={15}
                    label={t('admin:radioShows.minutes')}
                    value={String(slot.durationMinutes)}
                    onChange={(event) =>
                      patchSlot(index, {
                        durationMinutes: Math.min(
                          720,
                          Math.max(15, Number(event.target.value) || 15),
                        ),
                      })
                    }
                  />
                  <Button
                    size="icon-sm"
                    variant="secondary"
                    aria-label={t('admin:radioShows.removeSlot')}
                    onClick={() =>
                      patchDraft({
                        slots: editing.draft.slots.filter(
                          (_, i) => i !== index,
                        ),
                      })
                    }
                  >
                    <XIcon size={14} aria-hidden />
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                variant="secondary"
                className="self-start"
                onClick={() =>
                  patchDraft({
                    slots: [
                      ...editing.draft.slots,
                      {
                        dayOfWeek: 0,
                        startMinute: 20 * 60,
                        durationMinutes: 60,
                      },
                    ],
                  })
                }
              >
                <PlusIcon size={14} aria-hidden />
                {t('admin:radioShows.addSlot')}
              </Button>
            </fieldset>
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-sm font-semibold">
                {t('admin:radioShows.tracks')}
              </legend>
              {rotation.length === 0 ? (
                <p className="text-foreground-secondary text-xs">
                  {t('admin:radioShows.noRotation')}
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto">
                  {rotation.map((item) => (
                    <Checkbox
                      key={item.soundId}
                      label={`${item.artistName} — ${item.title}`}
                      checked={editing.draft.soundIds.includes(item.soundId)}
                      onChange={(checked) =>
                        patchDraft({
                          soundIds: checked
                            ? [...editing.draft.soundIds, item.soundId]
                            : editing.draft.soundIds.filter(
                                (id) => id !== item.soundId,
                              ),
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </fieldset>
          </div>
        ) : null}
      </Dialog>

      <ConfirmDialog
        isOpen={removing !== null}
        destructive
        title={t('admin:radioShows.deleteTitle', {
          name: removing?.name ?? '',
        })}
        description={t('admin:radioShows.deleteDescription')}
        confirmLabel={t('admin:radioShows.delete')}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const target = removing;
          setRemoving(null);
          if (target) {
            void deleteAdminRadioShow(target.id).then(load);
          }
        }}
      />
    </StudioPanel>
  );
}
