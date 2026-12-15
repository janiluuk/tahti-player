import { forwardRef, type ReactNode } from 'react';

import { cn } from '../../utils';
import {
  MediaArtworkLoadingProvider,
  useMediaArtworkLoading,
} from '../MediaArtwork';

type CardsRowItemMotionProps = {
  itemId: string;
  as?: 'div' | 'li';
  exiting?: boolean;
  className?: string;
  children: ReactNode;
};

/** One CardsRow item.
 * Cards (`div`) load their artwork eagerly so a row never waits to scroll;
 * list rows (`li`) inherit the surrounding loading mode. */
export const CardsRowItemMotion = forwardRef<
  HTMLDivElement & HTMLLIElement,
  CardsRowItemMotionProps
>(function CardsRowItemMotion(
  { itemId, as = 'div', exiting = false, className, children },
  ref,
) {
  const inheritedArtworkLoading = useMediaArtworkLoading();
  const Tag = as;

  return (
    <Tag
      ref={ref}
      className={cn(
        className,
        exiting &&
          'animate-out fade-out-0 zoom-out-95 fill-mode-forwards pointer-events-none duration-150',
      )}
      aria-hidden={exiting || undefined}
      data-cards-row-item={itemId}
      data-testid="cards-row-item-motion"
    >
      <MediaArtworkLoadingProvider
        value={as === 'li' ? inheritedArtworkLoading : 'eager'}
      >
        {children}
      </MediaArtworkLoadingProvider>
    </Tag>
  );
});
