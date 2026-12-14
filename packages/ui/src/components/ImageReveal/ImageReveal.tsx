import {
  FC,
  ReactNode,
  SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useSkipEnterMotion } from '../../hooks/useSkipEnterMotion';
import { cn } from '../../utils';

type ImageRevealProps = {
  src?: string;
  srcSet?: string;
  sizes?: string;
  alt?: string;
  enabled?: boolean;
  className?: string;
  imgClassName?: string;
  placeholder?: ReactNode;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  transitionDuration?: number;
  ease?: [number, number, number, number];
  onLoad?: () => void;
  onError?: () => void;
};

const loadedImages = new Map<string, HTMLImageElement>();
const MAX_CACHED_IMAGES = 64;

export const ImageReveal: FC<ImageRevealProps> = (props) => (
  <ImageRevealContent key={props.src} {...props} />
);

const ImageRevealContent: FC<ImageRevealProps> = ({
  src,
  srcSet,
  sizes,
  alt,
  enabled = true,
  className,
  imgClassName,
  placeholder,
  loading = 'lazy',
  decoding = 'async',
  transitionDuration = 0.2,
  ease = [0.22, 1, 0.36, 1],
  onLoad,
  onError,
}) => {
  const prefersReduced = useSkipEnterMotion();
  const [cached] = useState(() => Boolean(src && loadedImages.has(src)));
  const animationsDisabled = !enabled || !!prefersReduced || cached;

  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(cached);
  const [errored, setErrored] = useState(false);

  const showImage = Boolean(src) && !errored;

  const markLoaded = (img: HTMLImageElement) => {
    if (src) {
      loadedImages.delete(src);
      loadedImages.set(src, img.cloneNode(false) as HTMLImageElement);
      if (loadedImages.size > MAX_CACHED_IMAGES) {
        const oldest = loadedImages.keys().next().value;
        if (oldest !== undefined) {
          loadedImages.delete(oldest);
        }
      }
    }
    setLoaded(true);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (!loaded && !errored && img && img.complete && img.naturalWidth > 0) {
      markLoaded(img);
      onLoad?.();
    }
  }, [src, loaded, errored]);

  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    markLoaded(event.currentTarget);
    onLoad?.();
  };

  const handleError = () => {
    if (src) {
      loadedImages.delete(src);
    }
    setErrored(true);
    onError?.();
  };

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {showImage && (
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt ?? ''}
          className={cn(
            'h-full w-full object-cover',
            !animationsDisabled && 'transition-opacity',
            !animationsDisabled && !loaded && 'opacity-0',
            imgClassName,
          )}
          style={
            animationsDisabled
              ? undefined
              : {
                  transitionDuration: `${transitionDuration}s`,
                  transitionTimingFunction: `cubic-bezier(${ease.join(',')})`,
                }
          }
          onLoad={handleLoad}
          onError={handleError}
          loading={loading}
          decoding={decoding}
        />
      )}

      {((!showImage && placeholder) ||
        (src && !loaded && !errored && placeholder)) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {placeholder}
        </div>
      )}
    </div>
  );
};
