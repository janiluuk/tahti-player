import { useCallback, useEffect, useRef, useState } from 'react';

import { uploadSoundFile, type UploadSoundResult } from '../api/studio';

export type SoundUploadProgress = { loaded: number; total: number };

/**
 * One track upload with byte progress and Cancel. `sending` is true only
 * while the file itself is going to storage: that is the part leaving the
 * page would lose, so callers warn on leave while it is set.
 */
export function useSoundUpload() {
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState<SoundUploadProgress | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const sendingRef = useRef(false);

  const markSending = (next: boolean) => {
    sendingRef.current = next;
    setSending(next);
  };

  useEffect(() => () => controllerRef.current?.abort(), []);

  const start = useCallback(
    async (input: {
      file: File;
      title?: string;
      isPublic?: boolean;
    }): Promise<UploadSoundResult> => {
      const controller = new AbortController();
      controllerRef.current = controller;
      setBusy(true);
      setProgress({ loaded: 0, total: input.file.size });
      markSending(true);
      try {
        return await uploadSoundFile({
          ...input,
          signal: controller.signal,
          onProgress: (loaded, total) => setProgress({ loaded, total }),
          onStored: () => markSending(false),
        });
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        markSending(false);
        setBusy(false);
        setProgress(null);
      }
    },
    [],
  );

  const cancel = useCallback(() => controllerRef.current?.abort(), []);

  const isSending = useCallback(() => sendingRef.current, []);

  return { start, cancel, busy, sending, isSending, progress };
}

export function uploadPercent(progress: SoundUploadProgress | null): number {
  if (!progress || progress.total <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((progress.loaded / progress.total) * 100));
}
