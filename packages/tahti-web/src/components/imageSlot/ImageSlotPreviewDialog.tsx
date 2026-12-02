import { XIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  ImageReveal,
  MediaArtwork,
  Tooltip,
} from '@tahti-player/ui';

import { webT } from '../../lib/webT';
import { ConfirmDialog } from '../ConfirmDialog';
import { RecropButton } from './RecropButton';

export type ImageSlotFrame = {
  url: string;
  onDelete?: () => void;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  src: string | null | undefined;
  /** Slideshow / multi-image gallery frames shown as a strip below the
   * large preview. Omit for a single-image slot. */
  frames?: ImageSlotFrame[];
  onChangeClick: () => void;
  /** Shows Re-crop, for an image whose full original was kept. */
  onRecrop?: () => void;
  recropDisabled?: boolean;
  /** Omit the Delete action and its confirm dialog entirely — for a slot
   * where an image is always required (e.g. RadioStationCover has no
   * "empty" state, so clearing isn't a valid action). Defaults to false;
   * every other consumer is unaffected. */
  hideDelete?: boolean;
  confirmOpen?: boolean;
  clearing?: boolean;
  onRequestDelete?: () => void;
  onCancelDelete?: () => void;
  onConfirmDelete?: () => void | Promise<void>;
};

/** Shared large-preview modal for a "set image" upload slot — Change /
 * Delete actions reuse the slot's own upload flow and toast feedback. */
export function ImageSlotPreviewDialog({
  isOpen,
  onClose,
  label,
  src,
  frames,
  onChangeClick,
  onRecrop,
  recropDisabled = false,
  hideDelete = false,
  confirmOpen = false,
  clearing = false,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: Props) {
  const { t } = useTranslation('web');
  const showDelete = !hideDelete && Boolean(onRequestDelete);

  return (
    <>
      <Dialog.Root
        isOpen={isOpen && !confirmOpen}
        onClose={onClose}
        className="max-w-2xl"
      >
        <Dialog.Title>{label}</Dialog.Title>
        <div className="mt-3 flex flex-col gap-3">
          {src ? (
            <ImageReveal
              src={src}
              alt={label}
              enabled={false}
              className="border-border bg-background-secondary w-full rounded-md border"
              imgClassName="h-auto max-h-[60vh] object-contain"
            />
          ) : null}
          {frames && frames.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {frames.map((frame, index) => (
                <div
                  key={frame.url + index}
                  className="group border-border relative size-16 shrink-0 overflow-hidden rounded-md border"
                >
                  <MediaArtwork src={frame.url} alt="" imageReveal={false} />
                  {frame.onDelete ? (
                    <Tooltip
                      content={t('imageSlotPreviewDialog.removeImage')}
                      side="top"
                      wrapperClassName="absolute top-0.5 right-0.5"
                    >
                      <Button
                        variant="plain"
                        size="flexible"
                        type="button"
                        aria-label={t('imageSlotPreviewDialog.removeImage')}
                        className="bg-background/90 text-foreground hover:bg-accent-red flex size-5 items-center justify-center rounded-full whitespace-normal opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-white active:scale-100"
                        onClick={frame.onDelete}
                      >
                        <XIcon size={12} aria-hidden />
                      </Button>
                    </Tooltip>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <Dialog.Actions>
          {showDelete ? (
            <Button variant="secondary" onClick={onRequestDelete}>
              {t('imageSlotPreviewDialog.delete')}
            </Button>
          ) : null}
          {onRecrop ? (
            <RecropButton disabled={recropDisabled} onClick={onRecrop} />
          ) : null}
          <Button onClick={onChangeClick} variant="secondary">
            {t('imageSlotPreviewDialog.change')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>

      {showDelete ? (
        <ConfirmDialog
          destructive
          isOpen={confirmOpen}
          title={webT()('a11yNamed.removeQuestion', {
            name: label.toLowerCase(),
          })}
          description={t('imageSlotPreviewDialog.thisCanTBeUndone')}
          confirmLabel={
            clearing
              ? t('imageSlotPreviewDialogStates.removing')
              : t('imageSlotPreviewDialogStates.remove')
          }
          onCancel={() => onCancelDelete?.()}
          onConfirm={() => void onConfirmDelete?.()}
        />
      ) : null}
    </>
  );
}
