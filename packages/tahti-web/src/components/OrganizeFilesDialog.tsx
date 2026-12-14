import { FolderOpenIcon, Undo2Icon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  EditIconButton,
  Input,
  Loader,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import { formatNumber } from '../lib/locale';
import type {
  NativeOrganizeOptions,
  NativeOrganizePlan,
  NativeOrganizeResult,
  NativeOrganizeUndo,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { ConfirmDialog } from './ConfirmDialog';

const n = (value: number) => formatNumber(value);

const TEMPLATE_TOKENS =
  '{artist}, {albumArtist}, {album}, {title}, {track}, {disc}, {year}, {genre}';

const DEFAULT_TEMPLATE = '{albumArtist}/{album}/{disc}{track} - {title}';

/** Rows of the preview that can get their own layout. */
const EDITABLE_ROWS = 50;

/** The last organize of this session, until it is undone or replaced. */
let lastOrganize: NativeOrganizeUndo | null = null;

/** Test hook: forget the remembered organize. */
export function forgetLastOrganize() {
  lastOrganize = null;
}

/** Puts an organize back and reports how it went. */
async function undoOrganize(
  library: TahtiNativeLibrary,
  undo: NativeOrganizeUndo,
  onChanged: () => void,
) {
  const t = i18n.getFixedT(null, 'web');
  try {
    const result: NativeOrganizeResult =
      await library.catalog.organizeUndo(undo);
    if (lastOrganize === undo) {
      lastOrganize = null;
    }
    onChanged();
    const note = result.errors.length
      ? t('organizeUndo.leftAlone', {
          count: result.errors.length,
          error: result.errors[0],
        })
      : undefined;
    if (result.done === 0) {
      toast.error(t('organizeUndo.nothingPutBack'), { description: note });
    } else {
      toast.success(t('organizeUndo.putBack', { count: result.done }), {
        description: note,
      });
    }
  } catch (failure) {
    toast.error(
      failure instanceof Error
        ? failure.message
        : t('organizeUndo.couldNotUndo'),
    );
  }
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  library: TahtiNativeLibrary;
  ids: string[];
  onChanged: () => void;
};

/**
 * Optional: copy or move the selected tracks into a folder layout built from
 * their tags. Always previews first; files are never overwritten, and a move
 * (which changes the originals) asks for a second confirmation.
 */
export function OrganizeFilesDialog({
  isOpen,
  onClose,
  library,
  ids,
  onChanged,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [destination, setDestination] = useState('');
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [move, setMove] = useState(false);
  const [keepBoth, setKeepBoth] = useState(true);
  const [plan, setPlan] = useState<NativeOrganizePlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmingMove, setConfirmingMove] = useState(false);
  const [trackTemplates, setTrackTemplates] = useState<Record<string, string>>(
    {},
  );
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(
    null,
  );
  const [previous, setPrevious] = useState<NativeOrganizeUndo | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPlan(null);
      setError(null);
      setConfirmingMove(false);
      setTrackTemplates({});
      setEditing(null);
      setPrevious(lastOrganize);
    }
  }, [isOpen]);

  const overrides = useMemo(
    () => (Object.keys(trackTemplates).length > 0 ? trackTemplates : undefined),
    [trackTemplates],
  );

  const options = (): NativeOrganizeOptions => ({
    ids,
    destination,
    template,
    collision: keepBoth ? 'suffix' : 'skip',
    mode: move ? 'move' : 'copy',
    ...(overrides ? { trackTemplates: overrides } : {}),
  });

  // Any change to the inputs makes the shown preview stale.
  useEffect(() => {
    setPlan(null);
    setError(null);
  }, [destination, template, move, keepBoth, overrides]);

  useEffect(() => {
    if (!isOpen || !destination || !template.trim()) {
      return;
    }
    let cancelled = false;
    setChecking(true);
    library.catalog
      .organizePreview({
        ids,
        destination,
        template,
        collision: keepBoth ? 'suffix' : 'skip',
        mode: move ? 'move' : 'copy',
        ...(overrides ? { trackTemplates: overrides } : {}),
      })
      .then((value) => !cancelled && setPlan(value))
      .catch(
        (failure) =>
          !cancelled &&
          setError(
            failure instanceof Error ? failure.message : String(failure),
          ),
      )
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, ids, library, destination, template, move, keepBoth, overrides]);

  const saveTrackTemplate = () => {
    if (!editing) {
      return;
    }
    const text = editing.text.trim();
    setTrackTemplates((current) => {
      const next = { ...current };
      if (text === '' || text === template.trim()) {
        delete next[editing.id];
      } else {
        next[editing.id] = text;
      }
      return next;
    });
    setEditing(null);
  };

  const pick = async () => {
    try {
      const folder = await library.catalog.organizePickDestination();
      if (folder) {
        setDestination(folder);
      }
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:organizeFilesDialogLeftovers.couldNotPickFolder'),
      );
    }
  };

  const run = async () => {
    setConfirmingMove(false);
    setBusy(true);
    try {
      const result = await library.catalog.organizeApply(options(), move);
      const undo = result.undo ?? null;
      if (undo) {
        lastOrganize = undo;
      }
      onChanged();
      onClose();
      const undoAction = undo
        ? {
            label: t('organizeUndo.undo'),
            onClick: () => void undoOrganize(library, undo, onChanged),
          }
        : undefined;
      const notes = [
        result.skipped
          ? t('library:organizeFilesDialogBatch35.leftAlone', {
              value: n(result.skipped),
            })
          : '',
        result.errors.length
          ? t('library:organizeFilesDialogBatch35.failed', {
              value: n(result.errors.length),
              error: result.errors[0],
            })
          : '',
      ].filter(Boolean);
      if (result.errors.length && result.done === 0) {
        toast.error(i18n.t('web:toasts.noFilesOrganized'), {
          description: notes.join('; '),
        });
      } else {
        toast.success(
          move
            ? t('library:organizeFilesDialogStates.movedFiles', {
                count: result.done,
              })
            : t('library:organizeFilesDialogStates.copiedFiles', {
                count: result.done,
              }),
          {
            description: notes.join('; ') || undefined,
            action: undoAction,
          },
        );
      }
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:organizeFilesDialogBatch35.couldNotOrganize'),
      );
    } finally {
      setBusy(false);
    }
  };

  const canRun = !busy && !checking && plan !== null && plan.ready > 0;

  return (
    <>
      <Dialog.Root
        isOpen={isOpen}
        onClose={() => (busy ? undefined : onClose())}
        className="max-w-xl"
      >
        <Dialog.Title>{t('library:organizeFiles.organizeFiles')}</Dialog.Title>
        <Dialog.Description>
          {t('library:organizeFiles.putsTheSelectedTracksInto')}
        </Dialog.Description>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (move) {
              setConfirmingMove(true);
            } else {
              void run();
            }
          }}
        >
          <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto py-2 text-sm">
            {previous ? (
              <div
                className="flex flex-wrap items-center gap-2"
                data-testid="organize-undo-last"
              >
                <p className="text-foreground-secondary min-w-0 flex-1 text-xs">
                  {previous.mode === 'move'
                    ? t('organizeUndo.lastMove', {
                        count: previous.steps.length,
                      })
                    : t('organizeUndo.lastCopy', {
                        count: previous.steps.length,
                      })}
                </p>
                <Button
                  size="sm"
                  variant="text"
                  className="gap-1.5"
                  disabled={busy}
                  onClick={() => {
                    const undo = previous;
                    setPrevious(null);
                    void undoOrganize(library, undo, onChanged);
                  }}
                >
                  <Undo2Icon size={14} aria-hidden />
                  {t('organizeUndo.undoLast')}
                </Button>
              </div>
            ) : null}
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  label={t('library:organizeFiles.destinationFolder')}
                  value={destination}
                  readOnly
                  placeholder={t('library:organizeFiles.chooseAFolder')}
                />
              </div>
              <Button
                className="gap-1.5"
                variant="secondary"
                onClick={() => void pick()}
              >
                <FolderOpenIcon size={14} aria-hidden />
                {t('library:organizeFiles.choose')}
              </Button>
            </div>
            <Input
              label={t('library:organizeFiles.layout')}
              value={template}
              onChange={(event) => setTemplate(event.target.value)}
              placeholder={DEFAULT_TEMPLATE}
            />
            <p className="text-foreground-secondary text-xs">
              {t('library:organizeFilesDialogBatch35.layoutHint', {
                tokens: TEMPLATE_TOKENS,
              })}
            </p>
            <Toggle
              label={t('library:organizeFiles.moveFilesInsteadOfCopying')}
              checked={move}
              onChange={setMove}
            />
            <Toggle
              label={t('library:organizeFiles.ifAFileAlreadyExists')}
              checked={keepBoth}
              onChange={setKeepBoth}
            />
            {error ? (
              <p role="alert" className="text-accent-red-strong">
                {error}
              </p>
            ) : checking ? (
              <p className="text-foreground-secondary flex items-center gap-2">
                <Loader size="inline" shape="circle" />
                {t('library:organizeFiles.checking')}
              </p>
            ) : plan ? (
              <div className="flex flex-col gap-1">
                <p role="status">
                  {move
                    ? t('library:organizeFilesDialogBatch35.planMove', {
                        count: plan.ready,
                        value: n(plan.ready),
                      })
                    : t('library:organizeFilesDialogBatch35.planCopy', {
                        count: plan.ready,
                        value: n(plan.ready),
                      })}
                  {plan.unchanged
                    ? t('library:organizeFilesDialogBatch35.planUnchanged', {
                        value: n(plan.unchanged),
                      })
                    : ''}
                  {plan.collisions
                    ? t('library:organizeFilesDialogBatch35.planCollisions', {
                        value: n(plan.collisions),
                      })
                    : ''}
                  {plan.missing
                    ? t('library:organizeFilesDialogBatch35.planMissing', {
                        value: n(plan.missing),
                      })
                    : ''}
                  .
                </p>
                {!move && plan.originalsInWatchedFolders > 0 ? (
                  <p className="text-foreground-secondary text-xs">
                    {t('library:organizeFilesDialogBatch35.originalsWatched', {
                      count: plan.originalsInWatchedFolders,
                      value: n(plan.originalsInWatchedFolders),
                    })}
                  </p>
                ) : null}
                <ul className="flex flex-col gap-0.5">
                  {plan.items.slice(0, EDITABLE_ROWS).map((item) => {
                    const name = item.from.split(/[\\/]/).pop() ?? item.from;
                    const custom = trackTemplates[item.id] !== undefined;
                    if (editing?.id === item.id) {
                      return (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-end gap-1"
                        >
                          <div className="min-w-0 flex-1">
                            <Input
                              autoFocus
                              label={t(
                                'library:organizeTrackLayout.layoutFor',
                                {
                                  name,
                                },
                              )}
                              value={editing.text}
                              placeholder={template}
                              onChange={(event) =>
                                setEditing({
                                  id: item.id,
                                  text: event.target.value,
                                })
                              }
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  saveTrackTemplate();
                                } else if (event.key === 'Escape') {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  setEditing(null);
                                }
                              }}
                            />
                          </div>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={saveTrackTemplate}
                          >
                            {t('library:organizeTrackLayout.apply')}
                          </Button>
                          <Button
                            size="sm"
                            variant="text"
                            onClick={() => setEditing(null)}
                          >
                            {t('library:organizeTrackLayout.cancel')}
                          </Button>
                        </li>
                      );
                    }
                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-1"
                        data-testid="organize-row"
                      >
                        <Tooltip
                          content={`${item.from} → ${item.to || '—'}`}
                          side="top"
                        >
                          <p
                            className={`min-w-0 flex-1 truncate text-xs ${
                              item.status === 'ready'
                                ? 'text-foreground-secondary'
                                : 'text-accent-red-strong'
                            }`}
                          >
                            → {item.to || name}
                            {custom
                              ? ` · ${t('library:organizeTrackLayout.ownLayout')}`
                              : ''}
                          </p>
                        </Tooltip>
                        <EditIconButton
                          label={t(
                            'library:organizeTrackLayout.editLayoutFor',
                            {
                              name,
                            },
                          )}
                          onClick={() =>
                            setEditing({
                              id: item.id,
                              text: trackTemplates[item.id] ?? template,
                            })
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
                {plan.items.length > EDITABLE_ROWS ? (
                  <p className="text-foreground-secondary text-xs">
                    {t('library:organizeTrackLayout.more', {
                      count: plan.items.length - EDITABLE_ROWS,
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
          <Dialog.Actions>
            <Dialog.Close>{t('library:organizeFiles.cancel')}</Dialog.Close>
            <Button className="gap-1.5" disabled={!canRun} type="submit">
              {busy ? <Loader size="inline" shape="circle" /> : null}
              {move
                ? t('library:organizeFilesDialogStates.moveFiles')
                : t('library:organizeFilesDialogStates.copyFiles')}
            </Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
      <ConfirmDialog
        isOpen={confirmingMove}
        title={t('library:organizeFiles.moveTheseFiles')}
        description={t('library:organizeFilesDialogBatch35.moveConfirm', {
          count: plan?.ready ?? 0,
          value: n(plan?.ready ?? 0),
          destination,
        })}
        confirmLabel={t('library:organizeFiles.moveFiles')}
        destructive
        onCancel={() => setConfirmingMove(false)}
        onConfirm={() => void run()}
      />
    </>
  );
}
