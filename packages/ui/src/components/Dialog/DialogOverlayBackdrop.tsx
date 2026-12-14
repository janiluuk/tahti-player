import { DialogBackdrop } from '@headlessui/react';
import { FC } from 'react';

import { cn } from '../../utils';

export type DialogOverlayBackdropProps = {
  closing?: boolean;
};

export const DialogOverlayBackdrop: FC<DialogOverlayBackdropProps> = ({
  closing = false,
}) => (
  <DialogBackdrop
    className={cn(
      'fixed inset-0 bg-black/40',
      closing && 'animate-out fade-out-0 fill-mode-forwards duration-150',
    )}
  />
);
