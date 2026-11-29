import { Link } from '@tanstack/react-router';
import { UploadCloudIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError } from '@tahti-player/ui';

import {
  exportSoundToHearthis,
  type HearthisExportStatus,
} from '../../api/hearthis-export';
import { fetchMeIntegrations } from '../../api/integrations';

const STATUS_KEY = {
  pending: 'hearthisExportStates.pending',
  submitted: 'hearthisExportStates.submitted',
  delivered: 'hearthisExportStates.delivered',
  failed: 'hearthisExportStates.failed',
} as const satisfies Record<HearthisExportStatus, string>;

export function HearthisExportSection({
  soundId,
  initialStatus,
}: {
  soundId: string;
  initialStatus: HearthisExportStatus | null;
}) {
  const { t } = useTranslation('web');
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMeIntegrations()
      .then(({ data }) => {
        if (!cancelled) {
          setInstalled(
            data.find((item) => item.slug === 'hearthis-export')?.installed ??
              false,
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setInstalled(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (installed === null) {
    return null;
  }

  const inProgress = status === 'pending' || status === 'submitted';

  const run = async () => {
    setBusy(true);
    setError(null);
    const result = await exportSoundToHearthis(soundId);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setStatus(result.status);
  };

  return (
    <div className="border-border flex items-center gap-4 rounded-xl border p-4">
      <UploadCloudIcon
        size={28}
        className="text-primary-strong shrink-0"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {t('hearthisExportSectionText.pushToHearthisAt')}
        </p>
        <p
          className="text-foreground-secondary text-sm"
          data-testid="hearthis-export-status"
        >
          {!installed ? (
            <>
              {t('hearthisExportStates.installBefore')}{' '}
              <Link
                to="/settings/$section"
                params={{ section: 'integrations' }}
                className="underline"
              >
                {t('hearthisExportStates.settingsIntegrations')}
              </Link>{' '}
              {t('hearthisExportStates.installAfter')}
            </>
          ) : status ? (
            t(STATUS_KEY[status])
          ) : (
            t('hearthisExportStates.copyToAccount')
          )}
        </p>
        {error ? <InlineError className="mt-1">{error}</InlineError> : null}
      </div>
      {installed ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy || inProgress}
          onClick={() => void run()}
        >
          {busy
            ? t('hearthisEmbedImportStates.starting')
            : status === 'delivered'
              ? t('uiStringsBatch41.pushAgain')
              : status === 'failed'
                ? t('hearthisExportSectionStates.tryAgain')
                : t('hearthisExportSectionStates.push')}
        </Button>
      ) : null}
    </div>
  );
}
