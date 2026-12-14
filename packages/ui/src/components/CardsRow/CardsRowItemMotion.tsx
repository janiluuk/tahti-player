import { m, useReducedMotion } from 'motion/react';
import { forwardRef, type ReactNode } from 'react';

import { cn } from '../../utils';
import {
  MediaArtworkLoadingProvider,
  useMediaArtworkLoading,
} from '../MediaArtwork';

const EXIT_MS = 0.22;

type CardsRowItemMotionProps = {
  itemId: string;
  as?: 'div' | 'li';
  className?: string;
  children: ReactNode;
};

/** Fades + lightly scales out when a CardsRow item leaves (unfavorite, filter, etc.).
 * Cards (`div`) load their artwork eagerly so a row never waits to scroll;
 * list rows (`li`) inherit the surrounding loading mode. */
export const CardsRowItemMotion = forwardRef<
  HTMLDivElement & HTMLLIElement,
  CardsRowItemMotionProps
>(function CardsRowItemMotion(
  { itemId, as = 'div', className, children },
  ref,
) {
  const reduceMotion = useReducedMotion();
  const inheritedArtworkLoading = useMediaArtworkLoading();
  const MotionTag = as === 'li' ? m.li : m.div;

  return (
    <MotionTag
      ref={ref}
      initial={false}
      animate={{ opacity: 1, scale: 1 }}
      exit={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.96, transition: { duration: EXIT_MS } }
      }
      transition={{ duration: reduceMotion ? 0 : EXIT_MS, ease: 'easeOut' }}
      className={cn(className, 'origin-center')}
      data-cards-row-item={itemId}
      data-testid="cards-row-item-motion"
    >
      <MediaArtworkLoadingProvider
        value={as === 'li' ? inheritedArtworkLoading : 'eager'}
      >
        {children}
      </MediaArtworkLoadingProvider>
    </MotionTag>
  );
});
