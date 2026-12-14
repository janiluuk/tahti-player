import { DialogBackdrop } from '@headlessui/react';
import { FC } from 'react';

export const DialogOverlayBackdrop: FC = () => (
  <DialogBackdrop
    transition
    className="fixed inset-0 bg-black/40 transition-opacity duration-150 data-leave:data-closed:opacity-0 motion-reduce:transition-none"
  />
);
