import { DialogPanel, Dialog as HeadlessDialog } from '@headlessui/react';
import React, { FC, PropsWithChildren } from 'react';

import { usePresence } from '../../hooks/usePresence';
import { useSkipEnterMotion } from '../../hooks/useSkipEnterMotion';
import { cn } from '../../utils';
import { DialogContext } from './context';
import { DialogOverlayBackdrop } from './DialogOverlayBackdrop';
import { DialogXClose } from './DialogXClose';

const DIALOG_EXIT_MS = 150;

type DialogRootProps = PropsWithChildren<{
  isOpen: boolean;
  onClose: () => void;
  initialFocus?: React.RefObject<HTMLElement | null>;
  className?: string;
  showCloseButton?: boolean;
  /** Stacking class for the dialog layer. Raise it (e.g. `z-[70]`) for
   * dialogs opened from the full-screen player, which sits at `z-[60]`. */
  layerClassName?: string;
  /** Fill the whole viewport (no outer gutter or max width), e.g. an image
   * slideshow. Style the panel itself through `className`. */
  fullScreen?: boolean;
  'aria-label'?: string;
}>;

export const DialogRoot: FC<DialogRootProps> = ({
  isOpen,
  onClose,
  initialFocus,
  className,
  showCloseButton = true,
  layerClassName = 'z-50',
  fullScreen = false,
  'aria-label': ariaLabel,
  children,
}) => {
  const skipMotion = useSkipEnterMotion();
  const { mounted, closing } = usePresence(
    isOpen,
    skipMotion ? 0 : DIALOG_EXIT_MS,
  );
  return (
    <DialogContext.Provider value={{ onClose }}>
      {mounted && (
        <HeadlessDialog
          static
          open
          onClose={onClose}
          initialFocus={initialFocus}
          aria-label={ariaLabel}
          className={cn('relative', layerClassName)}
        >
          <DialogOverlayBackdrop closing={closing} />
          <div
            className={
              fullScreen
                ? 'pointer-events-none fixed inset-0 flex items-center justify-center'
                : 'pointer-events-none fixed inset-0 flex items-center justify-center p-4'
            }
          >
            <div
              className={
                fullScreen
                  ? 'pointer-events-auto flex h-full w-full flex-col'
                  : 'pointer-events-auto flex max-h-full w-full max-w-[calc(100vw-2rem)] flex-col'
              }
            >
              <DialogPanel
                className={cn(
                  closing &&
                    'animate-out fade-out-0 zoom-out-95 slide-out-to-bottom-2 fill-mode-forwards duration-150 ease-in',
                  'border-border bg-background shadow-shadow relative mx-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-md border-(length:--border-width) p-6',
                  fullScreen &&
                    'h-dvh max-h-dvh max-w-none rounded-none border-0 p-0',
                  className,
                )}
              >
                {children}
                {showCloseButton ? <DialogXClose /> : null}
              </DialogPanel>
            </div>
          </div>
        </HeadlessDialog>
      )}
    </DialogContext.Provider>
  );
};
