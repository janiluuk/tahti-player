import { FC, ReactNode } from 'react';

import { cn } from '../../utils';

export type PlayerBarRootProps = {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  className?: string;
  asFooter?: boolean;
};
export const PlayerBarRoot: FC<PlayerBarRootProps> = ({
  left,
  center,
  right,
  className = '',
  asFooter = true,
}) => {
  const Root = asFooter ? 'footer' : 'div';
  return (
    <Root
      className={cn(
        'bg-background/95 border-border flex h-[4.5rem] items-center border-t-(length:--border-width) px-5 shadow-[0_-10px_30px_rgba(0,0,0,0.16)] backdrop-blur-sm',
        className,
      )}
    >
      <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)_minmax(0,1fr)] items-center gap-5">
        <div className="min-w-0">{left}</div>
        <div className="flex w-full min-w-0 justify-center">{center}</div>
        <div className="justify-self-end">{right}</div>
      </div>
    </Root>
  );
};
