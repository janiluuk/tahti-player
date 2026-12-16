import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';

import {
  conversionTargetsFor,
  type ConversionTarget,
} from '../../lib/audioConversion';
import {
  getNativeLibrary,
  type NativeLibraryTrack,
} from '../../lib/nativeLibrary';
import { TrackConvertDialog } from '../TrackConvertDialog';

function errorText(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }
  return error instanceof Error ? error.message : String(error);
}

export function DesktopTrackConvertDialog({
  track,
  onClose,
  onConverted,
}: {
  track: NativeLibraryTrack;
  onClose: () => void;
  onConverted: () => void;
}) {
  const { t } = useTranslation('web');
  const library = getNativeLibrary();
  const [aac, setAac] = useState<boolean | null>(null);
  const [converting, setConverting] = useState<ConversionTarget | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const capabilities = library?.convertCapabilities;
    if (!capabilities) {
      setAac(false);
      return;
    }
    void capabilities().then(
      (result) => {
        if (!cancelled) {
          setAac(result.aac);
        }
      },
      () => {
        if (!cancelled) {
          setAac(false);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [library]);

  const offered = conversionTargetsFor(track.format);
  const targets = offered.filter((target) => target !== 'aac' || aac === true);
  const notice =
    aac === false && offered.includes('aac')
      ? t('trackConvert.aacNeedsFfmpeg')
      : null;

  const handleConvert = (target: ConversionTarget) => {
    if (!library?.convertTrack) {
      return;
    }
    setConverting(target);
    setError(null);
    void library.convertTrack(track.id, target).then(
      (result) => {
        setConverting(null);
        const name = result.path.split(/[\\/]/).pop() ?? result.path;
        toast.success(t('trackConvert.saved', { name }));
        onConverted();
        onClose();
      },
      (err: unknown) => {
        setConverting(null);
        setError(errorText(err));
      },
    );
  };

  return (
    <TrackConvertDialog
      isOpen
      title={track.title}
      sourceFormat={track.format}
      targets={targets}
      loading={aac === null}
      converting={converting}
      error={error}
      notice={notice}
      onConvert={handleConvert}
      onClose={onClose}
    />
  );
}
