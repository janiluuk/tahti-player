import { useEffect, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  InlineError,
  InlineLoader,
  Input,
} from '@tahti-player/ui';

import {
  fetchAdminAnnouncementSource,
  renderAdminAnnouncement,
  validateAnnouncementTrim,
  type AdminAnnouncementClip,
  type AdminAnnouncementSource,
} from '../../../api/admin';

type Fields = {
  startSec: string;
  endSec: string;
  fadeInSec: string;
  fadeOutSec: string;
};

function trimFields(
  t: TFunction<['web', 'admin']>,
): { key: keyof Fields; label: string }[] {
  return [
    { key: 'startSec', label: t('admin:announcementTrimDialogMore.startS') },
    { key: 'endSec', label: t('admin:announcementTrimDialogMore.endS') },
    { key: 'fadeInSec', label: t('admin:announcementTrimDialogMore.fadeInS') },
    {
      key: 'fadeOutSec',
      label: t('admin:announcementTrimDialogMore.fadeOutS'),
    },
  ];
}

export function AnnouncementTrimDialog({
  clip,
  onClose,
  onRendered,
}: {
  clip: AdminAnnouncementClip | null;
  onClose: () => void;
  onRendered: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [source, setSource] = useState<AdminAnnouncementSource | null>(null);
  const [fields, setFields] = useState<Fields>({
    startSec: '0',
    endSec: '',
    fadeInSec: '0',
    fadeOutSec: '0',
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!clip) {
      return;
    }
    let cancelled = false;
    setSource(null);
    setError(null);
    setFields({
      startSec: '0',
      endSec: clip.durationSec != null ? String(clip.durationSec) : '',
      fadeInSec: '0',
      fadeOutSec: '0',
    });
    void fetchAdminAnnouncementSource(clip.id).then((result) => {
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSource(result.source);
      if (result.source.durationSec != null) {
        setFields((current) => ({
          ...current,
          endSec: String(result.source.durationSec),
        }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [clip]);

  const durationSec = source?.durationSec ?? clip?.durationSec ?? null;

  const submit = () => {
    if (!clip) {
      return;
    }
    const trim = {
      startSec: Number(fields.startSec),
      endSec: Number(fields.endSec),
      fadeInSec: Number(fields.fadeInSec),
      fadeOutSec: Number(fields.fadeOutSec),
    };
    const invalid =
      fields.endSec.trim() === ''
        ? t('admin:announcementTrimDialogBatch31.setClipEnd')
        : validateAnnouncementTrim(trim, durationSec);
    if (invalid) {
      setError(invalid);
      return;
    }
    setPending(true);
    setError(null);
    void renderAdminAnnouncement(clip.id, trim).then((result) => {
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onRendered();
    });
  };

  return (
    <Dialog.Root isOpen={clip !== null} onClose={onClose} className="max-w-lg">
      <Dialog.Title>
        {t('admin:announcementTrimDialogBatch31.title', {
          title: clip?.title ?? '',
        })}
      </Dialog.Title>
      <Dialog.Description>
        {t('admin:announcementTrimDialog.theTrimIsAlwaysCut')}
      </Dialog.Description>
      <div className="flex flex-col gap-4">
        {source ? (
          <audio
            src={source.originalUrl}
            controls
            preload="metadata"
            aria-label={t(
              'admin:announcementTrimDialogLabels.originalUploadOfTitle',
              { title: source.title },
            )}
            className="w-full"
          />
        ) : !error ? (
          <InlineLoader
            label={t('admin:announcementTrimDialog.loadingTheOriginalUpload')}
          />
        ) : null}
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            {trimFields(t).map((field) => (
              <Input
                key={field.key}
                type="number"
                inputMode="decimal"
                variant="number"
                size="sm"
                min={0}
                max={field.key.startsWith('fade') ? 30 : undefined}
                step={0.1}
                label={field.label}
                value={fields[field.key]}
                onChange={(event) =>
                  setFields((current) => ({
                    ...current,
                    [field.key]: event.target.value,
                  }))
                }
              />
            ))}
          </div>
          {durationSec != null ? (
            <p className="text-foreground-secondary text-xs">
              {t('admin:announcementTrimDialogBatch31.originalLength', {
                seconds: durationSec,
              })}
            </p>
          ) : null}
          {error ? <InlineError>{error}</InlineError> : null}
          <div className="border-border flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('admin:announcementTrimDialog.cancel')}
            </Button>
            <Button disabled={pending} type="submit">
              {pending
                ? t('admin:announcementTrimDialogStates.rendering')
                : t('admin:announcementTrimDialogStates.renderTrim')}
            </Button>
          </div>
        </form>
      </div>
    </Dialog.Root>
  );
}
