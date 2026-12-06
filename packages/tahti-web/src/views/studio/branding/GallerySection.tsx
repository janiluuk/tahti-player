import { ImagePlusIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  FilePicker,
  FilterChips,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import type { PressKitImageItem } from '../../../api/artist-settings';
import { ArtistGalleryPanel } from '../../../components/ArtistGalleryPanel';
import { useImageCrop } from '../../../components/imageSlot/useImageCrop';
import { StudioPanel } from '../../../components/StudioPanel';
import { ACCEPTED_IMAGES } from './constants';
import type { PressKitState } from './usePressKit';

export function GallerySection({ kit }: { kit: PressKitState }) {
  const { t } = useTranslation(['web', 'studio']);
  const { prepareImages, cropDialog } = useImageCrop();
  const {
    images,
    setImages,
    galleryPublic,
    setVisibility,
    setGalleryUploadOpen,
    galleryUploadOpen,
    busy,
    setSelectedGalleryFiles,
    selectedGalleryFiles,
    uploadMode,
    setUploadMode,
    uploadGallery,
    includeUploads,
    setIncludeUploads,
  } = kit;
  return (
    <>
      <StudioPanel
        title={t('studio:brandingGallery.gallery')}
        action={
          <div className="flex items-center gap-3">
            <Toggle
              label={t('studio:brandingGallery.publicGallery')}
              showLabel
              labelPosition="start"
              labelClassName="text-foreground-secondary text-xs"
              checked={galleryPublic}
              onChange={(checked) => void setVisibility(checked)}
            />
            <Tooltip
              content={t('studio:brandingGallery.uploadMoreGalleryImages')}
              side="top"
            >
              <Button
                size="icon-sm"
                variant="secondary"
                aria-label={t('studio:brandingGallery.uploadMoreGalleryImages')}
                onClick={() => setGalleryUploadOpen(true)}
              >
                <ImagePlusIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
          </div>
        }
      >
        <ArtistGalleryPanel
          images={images}
          isOwner
          showUpload={false}
          onChange={(next) => setImages(next as PressKitImageItem[])}
        />
      </StudioPanel>
      <Dialog.Root
        isOpen={galleryUploadOpen}
        onClose={() => {
          if (!busy) {
            setGalleryUploadOpen(false);
            setSelectedGalleryFiles([]);
          }
        }}
        className="max-w-lg"
      >
        <Dialog.Title>
          {t('studio:brandingGallery.uploadGalleryImages')}
        </Dialog.Title>
        <Dialog.Description>
          {t('studio:brandingGallery.addImagesWithDragAnd')}
        </Dialog.Description>
        <div className="flex flex-col gap-4">
          <FilterChips
            items={[
              { id: 'append', label: t('studio:gallerySection.append') },
              { id: 'replace', label: t('studio:gallerySection.replace') },
            ]}
            selected={uploadMode}
            onChange={(id) => setUploadMode(id as 'append' | 'replace')}
            aria-label={t('studio:brandingGallery.galleryUploadMode')}
          />
          <FilePicker
            accept={ACCEPTED_IMAGES}
            multiple
            disabled={busy}
            selectedFiles={selectedGalleryFiles}
            labels={{
              title: t('studio:gallerySection.dropGalleryImagesHere'),
              description: t('studio:gallerySection.jpegPngOrWebp'),
              browse: t('studio:gallerySectionBatch32.chooseImages'),
              selected: t('studio:gallerySectionBatch32.readyToUpload'),
            }}
            onFiles={(files) => {
              void prepareImages(files, 'photo').then((prepared) => {
                if (prepared.length > 0) {
                  setSelectedGalleryFiles(prepared);
                  void uploadGallery(prepared);
                }
              });
            }}
          />
          {cropDialog}
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>
              {t('studio:brandingGallery.includeUploadedImagesInPress')}
            </span>
            <Toggle
              label={t('studio:brandingGallery.includeUploadedImagesInPress')}
              checked={includeUploads}
              onChange={setIncludeUploads}
            />
          </div>
        </div>
        <Dialog.Actions>
          <Button
            disabled={busy}
            variant="secondary"
            onClick={() => setGalleryUploadOpen(false)}
          >
            {t('studio:brandingGallery.done')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    </>
  );
}
