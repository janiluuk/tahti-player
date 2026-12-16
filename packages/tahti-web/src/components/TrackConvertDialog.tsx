import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, InlineError, InlineLoader } from '@tahti-player/ui';

import type { ConversionTarget } from '../lib/audioConversion';
import type { ConversionFailure } from '../lib/browserAudioEncode';

export function useConversionFailureMessage(): (
  reason: ConversionFailure,
) => string {
  const { t } = useTranslation('web');
  return (reason) => {
    switch (reason) {
      case 'channels':
        return t('trackConvert.errors.channels');
      case 'aac-unavailable':
        return t('trackConvert.errors.aacUnavailable');
      case 'decode':
        return t('trackConvert.errors.decode');
      case 'download':
        return t('trackConvert.errors.download');
      case 'encoder':
        return t('trackConvert.errors.encoder');
    }
  };
}

type Props = {
  isOpen: boolean;
  title: string;
  sourceFormat: string | null;
  targets: ConversionTarget[];
  loading: boolean;
  converting: ConversionTarget | null;
  error: string | null;
  notice?: string | null;
  onConvert: (target: ConversionTarget) => void;
  onClose: () => void;
};

export function TrackConvertDialog({
  isOpen,
  title,
  sourceFormat,
  targets,
  loading,
  converting,
  error,
  notice,
  onConvert,
  onClose,
}: Props) {
  const { t } = useTranslation('web');
  const labels: Record<ConversionTarget, string> = {
    flac: t('trackConvert.targets.flac'),
    mp3: t('trackConvert.targets.mp3'),
    aac: t('trackConvert.targets.aac'),
  };
  const busy = converting !== null;

  return (
    <Dialog.Root isOpen={isOpen} onClose={() => (busy ? undefined : onClose())}>
      <Dialog.Title>{t('trackConvert.title', { title })}</Dialog.Title>
      <Dialog.Description>
        {sourceFormat
          ? t('trackConvert.sourceFormat', {
              format: sourceFormat.toUpperCase(),
            })
          : t('trackConvert.unknownFormat')}
      </Dialog.Description>
      {loading ? <InlineLoader label={t('trackConvert.loading')} /> : null}
      {!loading && sourceFormat && targets.length === 0 ? (
        <p className="text-foreground-secondary text-sm">
          {t('trackConvert.nothingLower')}
        </p>
      ) : null}
      {targets.length > 0 ? (
        <div className="flex flex-col gap-2">
          {targets.map((target) => (
            <Button
              key={target}
              variant="secondary"
              disabled={busy}
              onClick={() => onConvert(target)}
            >
              {converting === target
                ? t('trackConvert.converting')
                : labels[target]}
            </Button>
          ))}
        </div>
      ) : null}
      {notice ? (
        <p className="text-foreground-secondary text-sm">{notice}</p>
      ) : null}
      {error ? <InlineError>{error}</InlineError> : null}
      <p className="text-foreground-secondary text-xs">
        {t('trackConvert.note')}
      </p>
      <Dialog.Actions>
        <Dialog.Close>{t('trackConvert.close')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
