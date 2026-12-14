import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  InlineError,
  Loader,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import { formatNumber } from '../lib/locale';
import type {
  NativeWriteTagsPreview,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';

const n = formatNumber;

type Props = {
  isOpen: boolean;
  onClose: () => void;
  library: TahtiNativeLibrary;
  ids: string[];
  onChanged: () => void;
};

/**
 * Explicit, optional write-back of hand-edited tags into the audio files.
 * Only edited fields of the selected tracks are written; each file is tagged
 * on a copy, verified, then swapped in, and a backup copy is kept beside it
 * unless switched off.
 */
export function WriteTagsDialog({
  isOpen,
  onClose,
  library,
  ids,
  onChanged,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [preview, setPreview] = useState<NativeWriteTagsPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [keepBackup, setKeepBackup] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let cancelled = false;
    setPreview(null);
    setError(null);
    library.catalog
      .writeTagsPreview(ids)
      .then((value) => !cancelled && setPreview(value))
      .catch(
        (failure) =>
          !cancelled &&
          setError(
            failure instanceof Error ? failure.message : String(failure),
          ),
      );
    return () => {
      cancelled = true;
    };
  }, [isOpen, ids, library]);

  const write = async () => {
    setBusy(true);
    try {
      const result = await library.catalog.writeTags(ids, keepBackup);
      onChanged();
      onClose();
      const notes = [
        result.failed.length
          ? t('library:writeTagsDialogBatch34.failedNote', {
              n: n(result.failed.length),
              reason: result.failed[0]?.reason,
            })
          : '',
        result.skipped.length
          ? t('library:writeTagsDialogBatch34.skippedNote', {
              n: n(result.skipped.length),
            })
          : '',
        result.fieldsUnsupported
          ? t('library:writeTagsDialogBatch34.fieldsUnsupported', {
              count: result.fieldsUnsupported,
              n: n(result.fieldsUnsupported),
            })
          : '',
      ].filter(Boolean);
      const message = t('library:writeTagsDialogBatch34.wroteTags', {
        count: result.written,
        n: n(result.written),
      });
      if (result.failed.length && result.written === 0) {
        toast.error(i18n.t('web:toasts.noFilesChanged'), {
          description: notes.join('; '),
        });
      } else {
        toast.success(message, {
          description: notes.join('; ') || undefined,
        });
      }
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : i18n.t('web:batch51.couldNotWriteTags'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onClose={() => (busy ? undefined : onClose())}
      className="max-w-lg"
    >
      <Dialog.Title>{t('library:writeTags.writeTagsToFiles')}</Dialog.Title>
      <Dialog.Description>
        {t('library:writeTags.savesYourEditedFieldsInto')}
      </Dialog.Description>
      {error ? (
        <InlineError>{error}</InlineError>
      ) : !preview ? (
        <p className="text-foreground-secondary flex items-center gap-2 text-sm">
          <Loader size="inline" shape="circle" />
          {t('library:writeTags.checking')}
        </p>
      ) : (
        <div className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto py-2 text-sm">
          <p role="status">
            {t('library:writeTagsDialogBatch34.willBeWritten', {
              count: preview.writable,
              n: n(preview.writable),
            })}
            {preview.noEdits
              ? t('library:writeTagsDialogBatch34.noEditsNote', {
                  n: n(preview.noEdits),
                })
              : ''}
            .
          </p>
          <p className="text-foreground-secondary text-xs">
            {t('library:writeTagsDialogBatch34.supportedFormats', {
              formats: preview.formats.join(', '),
            })}
          </p>
          {preview.skipped.length > 0 ? (
            <div className="flex flex-col gap-0.5 text-xs">
              <p className="font-medium">{t('library:writeTags.skipped')}</p>
              {preview.skipped.slice(0, 8).map((skip) => (
                <Tooltip key={skip.path} content={skip.path} side="top">
                  <p className="truncate">
                    {skip.path} — {skip.reason}
                  </p>
                </Tooltip>
              ))}
            </div>
          ) : null}
          <Toggle
            label={t('library:writeTags.keepABackupCopyOf')}
            checked={keepBackup}
            onChange={setKeepBackup}
          />
        </div>
      )}
      <Dialog.Actions>
        <Dialog.Close>{t('library:writeTags.cancel')}</Dialog.Close>
        <Button
          className="gap-1.5"
          disabled={busy || !preview || preview.writable === 0}
          onClick={() => void write()}
        >
          {busy ? <Loader size="inline" shape="circle" /> : null}
          {t('library:writeTagsDialogText.writeToFiles')}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
