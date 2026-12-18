import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';

import {
  conversionTargetsFor,
  type ConversionTarget,
} from '../lib/audioConversion';
import { conversionFailureOf } from '../lib/browserAudioEncode';
import { convertWebTrack, loadWebConversionSource } from '../lib/trackConvert';
import {
  TrackConvertDialog,
  useConversionFailureMessage,
} from './TrackConvertDialog';

export type WebConvertTarget = {
  channelSlug: string;
  soundId: string;
  title: string;
  artist?: string;
  album?: string;
};

type Source = { url: string; format: string | null };

export function WebTrackConvertDialog({
  target,
  onClose,
}: {
  target: WebConvertTarget;
  onClose: () => void;
}) {
  const { t } = useTranslation('web');
  const navigate = useNavigate();
  const failureMessage = useConversionFailureMessage();
  const [source, setSource] = useState<Source | null>(null);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState<ConversionTarget | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadWebConversionSource(target.channelSlug, target.soundId).then(
      (outcome) => {
        if (cancelled) {
          return;
        }
        setLoading(false);
        if (outcome.kind === 'gated') {
          toast.info(i18n.t('web:batch51.followOrShareBeforeDownload'));
          onClose();
          void navigate({ to: '/t/$id', params: { id: target.soundId } });
          return;
        }
        if (outcome.kind === 'failed') {
          setError(outcome.error);
          return;
        }
        setSource({ url: outcome.url, format: outcome.format });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [target, navigate, onClose]);

  const handleConvert = (format: ConversionTarget) => {
    if (!source) {
      return;
    }
    setConverting(format);
    setError(null);
    void convertWebTrack(source.url, format, target.title, {
      title: target.title,
      artist: target.artist,
      album: target.album,
    }).then(
      (fileName) => {
        setConverting(null);
        toast.success(t('trackConvert.saved', { name: fileName }));
        onClose();
      },
      (err: unknown) => {
        setConverting(null);
        setError(failureMessage(conversionFailureOf(err)));
      },
    );
  };

  return (
    <TrackConvertDialog
      isOpen
      title={target.title}
      sourceFormat={source?.format ?? null}
      targets={source ? conversionTargetsFor(source.format) : []}
      loading={loading}
      converting={converting}
      error={error}
      onConvert={handleConvert}
      onClose={onClose}
    />
  );
}
