import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { FC, ReactNode } from 'react';

type TrackContextMenuRootProps = {
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const TrackContextMenuRoot: FC<TrackContextMenuRootProps> = ({
  children,
  defaultOpen,
  open,
  onOpenChange,
}) => {
  return (
    <DropdownMenu.Root
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
    >
      {children}
    </DropdownMenu.Root>
  );
};
