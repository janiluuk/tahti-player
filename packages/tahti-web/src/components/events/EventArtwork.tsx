import type { ReactNode } from 'react';

import { MediaArtwork } from '@tahti-player/ui';

import { cn } from '../../lib/cn';
import { EventImageLoading } from './EventImageLoading';

/** Event artwork in a fixed frame. The whole picture always shows, never
 * cropped; the same picture, softly blurred, fills whatever the frame
 * leaves over so a poster in a wide slot still looks finished. */
export function EventArtwork({
  src,
  seed,
  className,
  children,
}: {
  src: string | null | undefined;
  seed: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('relative overflow-hidden', className)}>
      <MediaArtwork
        src={src}
        alt=""
        seed={seed}
        size="fill"
        fit="cover"
        className="scale-125 opacity-60 blur-2xl"
      />
      <MediaArtwork
        src={src}
        alt=""
        seed={seed}
        size="fill"
        fit="contain"
        loadingPlaceholder={<EventImageLoading />}
      />
      {children}
    </div>
  );
}
