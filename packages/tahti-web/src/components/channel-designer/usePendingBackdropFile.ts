import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import { MAX_HEADER_VIDEO_BYTES } from '../../api/channel-design';
import type { UseImageCrop } from '../imageSlot/useImageCrop';
import { HEADER_MEDIA_TYPES } from './slideshowOptions';

export function usePendingBackdropFile(
  markDirty: () => void,
  cropImage: UseImageCrop['cropImage'],
) {
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [pendingVideoPreviewUrl, setPendingVideoPreviewUrl] = useState<
    string | null
  >(null);

  const pendingPreviewUrlRef = useRef<string | null>(null);
  pendingPreviewUrlRef.current = pendingVideoPreviewUrl;
  useEffect(
    () => () => {
      if (pendingPreviewUrlRef.current) {
        URL.revokeObjectURL(pendingPreviewUrlRef.current);
      }
    },
    [],
  );

  const selectVideoFile = async (files: readonly File[]) => {
    const picked = files[0];
    if (!picked) {
      return;
    }
    if (!HEADER_MEDIA_TYPES.includes(picked.type)) {
      toast.error(i18n.t('web:toasts.backdropFileType'));
      return;
    }
    const file = picked.type.startsWith('image/')
      ? await cropImage(picked, 'wide')
      : picked;
    if (!file) {
      return;
    }
    if (file.size > MAX_HEADER_VIDEO_BYTES) {
      toast.error(i18n.t('web:toasts.backdropFileTooLarge'));
      return;
    }
    if (pendingPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingPreviewUrlRef.current);
    }
    setPendingVideoFile(file);
    setPendingVideoPreviewUrl(URL.createObjectURL(file));
    markDirty();
  };

  const discardPendingVideo = () => {
    if (pendingPreviewUrlRef.current) {
      URL.revokeObjectURL(pendingPreviewUrlRef.current);
    }
    setPendingVideoFile(null);
    setPendingVideoPreviewUrl(null);
  };

  return {
    pendingVideoFile,
    pendingVideoPreviewUrl,
    selectVideoFile,
    discardPendingVideo,
  };
}
