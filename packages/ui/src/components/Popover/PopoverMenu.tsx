import { ComponentProps, forwardRef } from 'react';

import { cn } from '../../utils';

type PopoverMenuProps = ComponentProps<'div'>;

export const PopoverMenu = forwardRef<HTMLDivElement, PopoverMenuProps>(
  function PopoverMenu({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('flex min-w-48 flex-col overflow-hidden', className)}
        {...props}
      />
    );
  },
);
