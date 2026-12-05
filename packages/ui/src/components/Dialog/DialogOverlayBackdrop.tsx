import { DialogBackdrop } from '@headlessui/react';
import { m } from 'motion/react';
import { FC } from 'react';

export const DialogOverlayBackdrop: FC = () => (
  <m.div
    initial={{ opacity: 1 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.15 }}
  >
    <DialogBackdrop className="fixed inset-0 bg-black/40" />
  </m.div>
);
