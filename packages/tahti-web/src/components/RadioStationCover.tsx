import { PencilIcon } from 'lucide-react';
import { useEffect, useRef, useState, type FC, type RefObject } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  HiddenFileInput,
  ImageReveal,
  Loader,
  Tooltip,
} from '@tahti-player/ui';

import { cn } from '../lib/cn';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../lib/imageUploadContentType';
import {
  canEditRadioStationCover,
  persistRadioStationCover,
  uploadRadioCoverFile,
} from '../lib/radioStationCover';
import { webT } from '../lib/webT';
import { useAuthStore } from '../stores/authStore';
import { ImageSlotPreviewDialog } from './imageSlot/ImageSlotPreviewDialog';
import { useImageCrop } from './imageSlot/useImageCrop';

type RadioStationCoverProps = {
  src: string;
  label: string;
  stationName: string;
  catalogStationId?: string;
  presetId?: string;
  className?: string;
  persist?: boolean;
  onCoverChange?: (url: string) => void;
};

type RadioStationCoverEditButtonProps = Omit<RadioStationCoverProps, 'src'> & {
  className?: string;
  /** Lets a parent that renders its own click target (e.g.
   * RadioStationCover's preview modal "Change" button) trigger this
   * button's file picker imperatively, without reaching into its
   * internal `inputRef`. */
  onRegisterOpenPicker?: (open: () => void) => void;
  presentation?: 'overlay' | 'button';
};

const openCoverPicker = (
  inputRef: RefObject<HTMLInputElement | null>,
  busy: boolean,
) => {
  if (!busy) {
    inputRef.current?.click();
  }
};

async function replaceCover(options: {
  file: File | undefined;
  label: string;
  stationName: string;
  catalogStationId?: string;
  presetId?: string;
  persist: boolean;
  onCoverChange?: (url: string) => void;
}): Promise<void> {
  if (!options.file) {
    return;
  }
  const uploaded = await uploadRadioCoverFile(options.file);
  if (!uploaded.ok) {
    toast.error(uploaded.error);
    return;
  }
  if (options.persist) {
    const persisted = await persistRadioStationCover({
      catalogStationId: options.catalogStationId,
      presetId: options.presetId,
      stationName: options.stationName,
      logoUrl: uploaded.data.url,
    });
    if (!persisted.ok) {
      toast.error(persisted.error);
      return;
    }
  }
  options.onCoverChange?.(uploaded.data.url);
  toast.success(
    webT()('radioStationCoverBatch35.coverUpdated', { name: options.label }),
  );
}

export const RadioStationCoverEditButton: FC<
  RadioStationCoverEditButtonProps
> = ({
  label,
  stationName,
  catalogStationId,
  presetId,
  className,
  persist = true,
  onCoverChange,
  onRegisterOpenPicker,
  presentation = 'overlay',
}) => {
  const user = useAuthStore((state) => state.user);
  const canEdit = canEditRadioStationCover(user);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { cropImage, cropDialog } = useImageCrop();

  useEffect(() => {
    onRegisterOpenPicker?.(() => openCoverPicker(inputRef, busy));
  }, [busy, onRegisterOpenPicker]);

  if (!canEdit) {
    return null;
  }

  return (
    <>
      <Tooltip
        content={webT()('a11yNamed.editCover', { name: label })}
        side="bottom"
        wrapperClassName="inline-flex"
      >
        <Button
          variant={presentation === 'button' ? 'secondary' : 'text'}
          size={presentation === 'button' ? 'sm' : 'icon-sm'}
          type="button"
          disabled={busy}
          aria-label={webT()('a11yNamed.editCover', { name: label })}
          data-testid="radio-station-cover-edit"
          className={cn(
            'disabled:cursor-wait',
            presentation === 'overlay' &&
              'bg-background/80 hover:bg-background/90 size-8 rounded-full p-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100',
            className,
          )}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            openCoverPicker(inputRef, busy);
          }}
        >
          {busy ? (
            <Loader size="sm" shape="circle" />
          ) : (
            <PencilIcon size={16} aria-hidden />
          )}
          {presentation === 'button'
            ? webT()('radioStationCoverBatch35.editCoverImage')
            : null}
        </Button>
      </Tooltip>
      <HiddenFileInput
        ref={inputRef}
        accept={IMAGE_UPLOAD_ACCEPT_ATTR}
        disabled={busy}
        onFiles={([picked]) => {
          if (!picked) {
            return;
          }
          void cropImage(picked, 'icon').then((file) => {
            if (!file) {
              return;
            }
            setBusy(true);
            void replaceCover({
              file,
              label,
              stationName,
              catalogStationId,
              presetId,
              persist,
              onCoverChange,
            }).finally(() => setBusy(false));
          });
        }}
      />
      {cropDialog}
    </>
  );
};

export const RadioStationCover: FC<RadioStationCoverProps> = ({
  src,
  label,
  stationName,
  catalogStationId,
  presetId,
  className,
  persist = true,
  onCoverChange,
}) => {
  const { t } = useTranslation('web');
  const user = useAuthStore((state) => state.user);
  const canEdit = canEditRadioStationCover(user);
  const [previewOpen, setPreviewOpen] = useState(false);
  const openPickerRef = useRef<(() => void) | null>(null);

  const coverImage = (
    <div data-testid="radio-station-cover-image" className="size-full">
      <ImageReveal
        src={src || undefined}
        alt=""
        className="size-full"
        placeholder={<div className="bg-background-secondary size-full" />}
      />
    </div>
  );

  return (
    <div
      data-testid="radio-station-cover"
      className={cn('group relative size-full', className)}
    >
      {canEdit ? (
        <Tooltip
          content={t('radioStationCoverLabels.previewLabelCover', { label })}
          side="bottom"
          wrapperClassName="block size-full"
        >
          <Button
            variant="text"
            size="flexible"
            type="button"
            aria-label={t('radioStationCoverLabels.previewLabelCover', {
              label,
            })}
            className="block size-full rounded-none p-0 text-left hover:bg-transparent active:scale-100"
            onClick={() => setPreviewOpen(true)}
          >
            {coverImage}
          </Button>
        </Tooltip>
      ) : (
        coverImage
      )}
      {canEdit ? (
        <>
          <RadioStationCoverEditButton
            label={label}
            stationName={stationName}
            catalogStationId={catalogStationId}
            presetId={presetId}
            persist={persist}
            onCoverChange={onCoverChange}
            onRegisterOpenPicker={(open) => {
              openPickerRef.current = open;
            }}
            className="absolute top-1 right-1 z-10 size-8 rounded-full"
          />
          <ImageSlotPreviewDialog
            isOpen={previewOpen}
            onClose={() => setPreviewOpen(false)}
            label={webT()('imageAlts30j.cover', { name: label })}
            src={src}
            hideDelete
            onChangeClick={() => {
              setPreviewOpen(false);
              openPickerRef.current?.();
            }}
          />
        </>
      ) : null}
    </div>
  );
};
