import { Outlet, useRouterState } from '@tanstack/react-router';
import { memo } from 'react';

import { useSkipEnterMotion } from '../hooks/useSkipEnterMotion';
import { cn } from '../utils';

// Memoized so a parent re-render for unrelated state (e.g. AppShell during a
// sidebar resize drag) doesn't re-run the router subscription and outlet
// tree below when `fast` hasn't actually changed.
export const RouteTransition = memo(function RouteTransition({
  fast = false,
}: {
  /** High-frequency in-section navigation (Studio/Admin/Library/Listen
   * tabs): no remount per pathname, so the shared chrome every one of these
   * pages re-declares (AdminGate/AdminPageLayout, StudioGate/StudioNav,
   * Listen's own tab bar) reconciles in place instead of flickering. */
  fast?: boolean;
}) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const skipEnter = useSkipEnterMotion();

  if (fast) {
    return (
      <div className="min-h-full w-full">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-full w-full">
      <div
        key={pathname}
        data-testid="route-transition-page"
        className={cn(
          'min-h-full w-full [view-transition-name:route-page]',
          !skipEnter &&
            'animate-in fade-in-0 slide-in-from-right-2 zoom-in-[0.995] duration-160 ease-out',
        )}
      >
        <Outlet />
      </div>
    </div>
  );
});
