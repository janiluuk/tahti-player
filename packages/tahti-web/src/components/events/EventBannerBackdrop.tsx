import { useState } from 'react';

import { MediaArtwork, usePrefersReducedMotion } from '@tahti-player/ui';

import {
  useBackdropFrameMonitor,
  useBackdropFramesSlow,
} from '../../lib/backdropMotion';
import { cn } from '../../lib/cn';
import { hasSoftwareWebGL } from '../../lib/webgl';

/** The event banner (or default artwork) blurred and slowly drifting behind
 * the event hero. Fills its positioned parent; still under reduced motion,
 * without a GPU and once the frame monitor sees frames drop, where each
 * drift step re-blurs the whole banner. */
export function EventBannerBackdrop({
  src,
  seed,
  className,
}: {
  src: string | null;
  seed: string;
  className?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [softwareRendering] = useState(hasSoftwareWebGL);
  const framesSlow = useBackdropFramesSlow();
  const still = reducedMotion || softwareRendering || framesSlow;
  useBackdropFrameMonitor(!still);
  return (
    <div
      aria-hidden
      data-testid="event-banner-backdrop"
      data-still={still || undefined}
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 overflow-hidden',
        className,
      )}
    >
      <div className="tahti-event-backdrop-drift absolute -inset-[15%] opacity-80 blur-2xl saturate-150">
        <MediaArtwork
          src={src}
          renditionWidth={1280}
          alt=""
          seed={seed}
          imageReveal={false}
        />
      </div>
      <div className="from-background/25 via-background/55 to-background absolute inset-0 bg-linear-to-b" />
    </div>
  );
}
