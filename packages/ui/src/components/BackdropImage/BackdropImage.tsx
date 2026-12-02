import { FC, useState } from 'react';

import { ImageReveal } from '../ImageReveal';
import { renditionSrcSet, useMediaArtworkRendition } from '../MediaArtwork';

export type BackdropImageProps = {
  src: string;
  alt?: string;
  className?: string;
  /** Classes for the `<img>` itself when `reveal` wraps it. */
  imgClassName?: string;
  /** Rendered width for picking a copy; a full-bleed backdrop is `100vw`. A
   * heavily blurred backdrop can pass a small fixed width such as `640px`. */
  sizes?: string;
  /** Fades the image in through `ImageReveal`. */
  reveal?: boolean;
  'data-testid'?: string;
};

/** A cover-fit background image (channel backdrop, profile banner) that
 * loads a server-made copy sized for the viewport under a
 * `MediaArtworkRenditionProvider`. A copy that fails to load falls back to
 * the original; an original that fails hides the image. */
export const BackdropImage: FC<BackdropImageProps> = ({
  src,
  alt = '',
  className,
  imgClassName,
  sizes = '100vw',
  reveal = false,
  'data-testid': dataTestId,
}) => {
  const renditionFor = useMediaArtworkRendition();
  const [failed, setFailed] = useState<{ src: string; level: 1 | 2 } | null>(
    null,
  );
  const level = failed?.src === src ? failed.level : 0;
  const srcSet =
    level === 0 && renditionFor ? renditionSrcSet(src, renditionFor) : null;
  if (level === 2) {
    return null;
  }
  const onError = () => setFailed({ src, level: srcSet ? 1 : 2 });

  if (reveal) {
    return (
      <ImageReveal
        key={srcSet ? 'set' : 'original'}
        src={src}
        srcSet={srcSet ?? undefined}
        sizes={sizes}
        alt={alt}
        className={className}
        imgClassName={imgClassName}
        onError={onError}
      />
    );
  }
  return (
    <img
      src={src}
      srcSet={srcSet ?? undefined}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      className={className}
      onError={onError}
      aria-hidden={alt ? undefined : true}
      data-testid={dataTestId}
    />
  );
};
