import { useEffect, useMemo, useState } from 'react';

import { usePrefersReducedMotion } from '@tahti-player/ui';

import {
  backdropVideoPoster,
  backdropVideoSources,
  preferredBackdropVideoHeight,
} from '../lib/backdropVideo';
import { cn } from '../lib/cn';
import type { VideoEffectSettings } from '../lib/videoEffects';
import { VideoEffectCanvas } from './visuals/VideoEffectCanvas';

type Props = {
  src: string;
  className?: string;
  muted?: boolean;
  /** Re-colors the video through a WebGL shader. Skipped for viewers who
   * prefer reduced motion and for videos hosted outside Tahti. */
  effect?: VideoEffectSettings | null;
  accent?: string;
  'data-testid'?: string;
};

type NavigatorConnection = { saveData?: boolean; effectiveType?: string };

function preferredHeight() {
  if (typeof window === 'undefined') {
    return 720;
  }
  const connection = (
    navigator as Navigator & { connection?: NavigatorConnection }
  ).connection;
  return preferredBackdropVideoHeight(
    window.innerWidth,
    window.devicePixelRatio || 1,
    connection,
  );
}

/** A looping background video. Plays the transcoded copy that fits the
 * screen (falling back to the upload), shows its poster until the first
 * frame, and pauses while off screen or in a background tab. */
export function BackdropVideo({
  src,
  className,
  muted = true,
  effect,
  accent = '#ffffff',
  'data-testid': testId,
}: Props) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const sources = useMemo(
    () => backdropVideoSources(src, { preferHeight: preferredHeight() }),
    [src],
  );
  const poster = backdropVideoPoster(src);
  // WebGL can only sample a cross-origin video the CDN serves with CORS;
  // other hosts would taint the texture or refuse the anonymous request.
  const fromMediaHost = poster !== undefined;
  const showEffect = Boolean(effect) && fromMediaHost && !reducedMotion;

  useEffect(() => {
    if (!video) {
      return;
    }
    if (reducedMotion) {
      video.pause();
      return;
    }
    let onScreen = true;
    const sync = () => {
      if (onScreen && document.visibilityState === 'visible') {
        const playing = video.play();
        if (playing && typeof playing.catch === 'function') {
          void playing.catch(() => undefined);
        }
      } else {
        video.pause();
      }
    };
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            sync();
          });
    observer?.observe(video);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [video, reducedMotion]);

  return (
    <div
      className={cn('overflow-hidden', className)}
      data-testid={testId}
      data-reduced-motion={reducedMotion || undefined}
    >
      <video
        key={src}
        ref={setVideo}
        className={cn(
          'absolute inset-0 h-full w-full object-cover',
          showEffect && 'opacity-0',
        )}
        poster={poster}
        autoPlay={!reducedMotion}
        loop={!reducedMotion}
        muted={muted}
        playsInline
        preload={reducedMotion ? 'metadata' : 'auto'}
        crossOrigin={showEffect ? 'anonymous' : undefined}
        aria-hidden="true"
      >
        {sources.map((source) => (
          <source key={source.src} src={source.src} type={source.type} />
        ))}
      </video>
      {showEffect && effect ? (
        <VideoEffectCanvas
          video={video}
          effect={effect}
          accent={accent}
          className="absolute inset-0"
        />
      ) : null}
    </div>
  );
}
