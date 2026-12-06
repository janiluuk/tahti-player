import { m } from 'motion/react';
import { FC, ReactNode } from 'react';

import { useSkipEnterMotion } from '../../hooks/useSkipEnterMotion';
import { cn } from '../../utils';
import { ScrollableArea } from '../ScrollableArea';

type ViewShellClasses = {
  root?: string;
  title?: string;
  scrollableArea?: string;
  content?: string;
};

type ViewShellProps = {
  children: ReactNode;
  title?: string;
  /** One line under the title; may hold a link (e.g. an event's host). */
  subtitle?: ReactNode;
  /**
   * Icon buttons (Add new, Edit, ...) shown top-right, opposite the
   * title. When set, the header switches to a left title / right
   * actions row with tighter spacing before the content.
   */
  actions?: ReactNode;
  corner?: ReactNode;
  'data-testid'?: string;
  classes?: ViewShellClasses;
};

export const ViewShell: FC<ViewShellProps> = ({
  children,
  title,
  subtitle,
  actions,
  corner,
  'data-testid': dataTestId,
  classes,
}) => {
  const skipEnter = useSkipEnterMotion();

  return (
    <div
      className={cn(
        'bg-background relative flex h-full min-h-0 w-full flex-1 flex-col items-start justify-start px-6 pt-6',
        classes?.root,
      )}
      data-testid={dataTestId}
    >
      {corner}
      {actions ? (
        <div className="mb-3 flex w-full flex-0 flex-row flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div
            className={cn('flex min-w-0 flex-col text-left', corner && 'pl-14')}
          >
            {title && (
              <h1
                className={cn('text-2xl font-bold sm:text-3xl', classes?.title)}
                data-testid="title"
              >
                {title}
              </h1>
            )}
            {subtitle && (
              <p
                className="text-foreground-secondary mt-1 text-sm"
                data-testid="subtitle"
              >
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex max-w-full flex-shrink-0 flex-row flex-wrap items-center gap-2 pt-1">
            {actions}
          </div>
        </div>
      ) : (
        <>
          {title && (
            <h1
              className={cn(
                'flex w-full flex-0 flex-row text-2xl font-bold sm:text-3xl',
                subtitle ? 'mb-1' : 'mb-6',
                corner ? 'pl-14' : 'text-left',
                classes?.title,
              )}
              data-testid="title"
            >
              {title}
            </h1>
          )}
          {subtitle && (
            <p
              className={cn(
                'text-foreground-secondary mb-6 w-full flex-0 text-sm',
                corner ? 'pl-14' : 'text-left',
              )}
              data-testid="subtitle"
            >
              {subtitle}
            </p>
          )}
        </>
      )}
      <m.div
        className="flex min-h-0 w-full flex-1 flex-col"
        initial={skipEnter ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        <ScrollableArea
          className={cn(
            'flex min-h-0 w-full flex-1 flex-col',
            classes?.scrollableArea,
          )}
          viewportClassName={classes?.content}
        >
          {children}
        </ScrollableArea>
      </m.div>
    </div>
  );
};
