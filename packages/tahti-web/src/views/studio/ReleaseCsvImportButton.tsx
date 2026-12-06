import { FileUpIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  FilePicker,
  Textarea,
  Tooltip,
} from '@tahti-player/ui';

import {
  importReleasesCsv,
  RELEASE_CSV_COLUMNS,
  type ReleaseImportResult,
} from '../../api/release-import';
import { webT } from '../../lib/webT';

export function ReleaseCsvImportButton({
  onImported,
  open: openProp,
  onOpenChange,
  hideTrigger = false,
}: {
  onImported: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReleaseImportResult | null>(null);

  const close = () => {
    setOpen(false);
    setCsv('');
    setResult(null);
  };

  const readFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setCsv(await file.text());
    setResult(null);
  };

  const submit = async () => {
    setBusy(true);
    const res = await importReleasesCsv(csv);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setResult(res.data);
    if (res.data.created > 0) {
      toast.success(
        webT()('strings50n.createdReleases', { count: res.data.created }),
      );
      onImported();
    }
  };

  return (
    <>
      {hideTrigger ? null : (
        <Tooltip
          content={t('studio:releaseCsvImportButton.importFromCsv')}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={t(
              'studio:releaseCsvImportButton.importReleasesFromCsv',
            )}
            onClick={() => setOpen(true)}
          >
            <FileUpIcon size={16} aria-hidden />
          </Button>
        </Tooltip>
      )}
      <Dialog.Root isOpen={open} onClose={close} className="max-w-xl">
        <Dialog.Title>
          {t('studio:releaseCsvImportButton.importReleasesFromCsv')}
        </Dialog.Title>
        <Dialog.Description>
          {t('studio:releaseCsvImportButton.description', {
            columns: RELEASE_CSV_COLUMNS.join(', '),
          })}
        </Dialog.Description>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="flex flex-col gap-3 py-4">
            <FilePicker
              accept=".csv,text/csv"
              labels={{
                title: t('studio:releaseCsvImportButtonMore.chooseACsvFile'),
                description: t(
                  'studio:releaseCsvImportButtonMore.orPasteTheRowsBelow',
                ),
                browse: 'Browse',
              }}
              onFiles={(files) => void readFile(files[0])}
            />
            <Textarea
              submitOnModEnter
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label={t('studio:releaseCsvImportButton.csvRows')}
              rows={8}
              value={csv}
              onChange={(event) => {
                setCsv(event.target.value);
                setResult(null);
              }}
              placeholder="releaseTitle,type,releaseDate,trackTitle&#10;Night Drive,EP,2026-10-01,Intro"
              className="font-mono text-xs"
            />
            {result ? (
              <div className="text-sm" role="status">
                <p>
                  {t('studio:releaseCsvImportButton.result', {
                    created: result.created,
                    skipped: result.skipped,
                  })}
                </p>
                {result.errors.length > 0 ? (
                  <ul className="text-accent-red-strong mt-1 list-disc pl-5 text-xs">
                    {result.errors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
          <Dialog.Actions>
            <Dialog.Close>
              {result
                ? t('studio:releaseCsvImportButtonStates.done')
                : t('studio:releaseCsvImportButtonStates.cancel')}
            </Dialog.Close>
            <Button type="submit" disabled={busy || !csv.trim()}>
              {busy
                ? t('studio:releaseCsvImportButtonStates.importing')
                : t('studio:releaseCsvImportButtonStates.import')}
            </Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
    </>
  );
}
