import { imageRenditionUrl, sameOriginArtworkSrc } from './imageRenditions';

const ORIGIN = 'https://cdn.example';

describe('imageRenditionUrl', () => {
  it('appends the width suffix for public images on the media host', () => {
    expect(
      imageRenditionUrl(`${ORIGIN}/tahti/avatars/me/a.JPG`, 256, ORIGIN),
    ).toBe(`${ORIGIN}/tahti/avatars/me/a.JPG.w256.webp`);
  });

  it('maps the 384 px card width like any other', () => {
    expect(imageRenditionUrl(`${ORIGIN}/tahti/media/a.png`, 384, ORIGIN)).toBe(
      `${ORIGIN}/tahti/media/a.png.w384.webp`,
    );
    expect(
      imageRenditionUrl('/artwork-presets/artwork-03.webp', 384, ORIGIN),
    ).toBe('/artwork-presets/artwork-03.w384.webp');
  });

  it('leaves other hosts, presigned links, SVG and renditions alone', () => {
    expect(
      imageRenditionUrl('https://elsewhere.example/a.png', 640, ORIGIN),
    ).toBeNull();
    expect(
      imageRenditionUrl(`${ORIGIN}/tahti/a.png?X-Amz-Signature=x`, 640, ORIGIN),
    ).toBeNull();
    expect(imageRenditionUrl(`${ORIGIN}/tahti/a.svg`, 640, ORIGIN)).toBeNull();
    expect(
      imageRenditionUrl(`${ORIGIN}/tahti/a.png.w640.webp`, 640, ORIGIN),
    ).toBeNull();
    expect(imageRenditionUrl('/assets/cover.png', 640, ORIGIN)).toBeNull();
  });

  it('maps the bundled default covers to their 256, 384 and 640 px copies', () => {
    expect(
      imageRenditionUrl('/artwork-presets/artwork-07.webp', 256, ORIGIN),
    ).toBe('/artwork-presets/artwork-07.w256.webp');
    expect(
      imageRenditionUrl(
        `${window.location.origin}/artwork-presets/artwork-12.webp`,
        640,
        ORIGIN,
      ),
    ).toBe('/artwork-presets/artwork-12.w640.webp');
    expect(
      imageRenditionUrl('/artwork-presets/artwork-12.webp', 1280, ORIGIN),
    ).toBe('/artwork-presets/artwork-12.webp');
    expect(
      imageRenditionUrl('/artwork-presets/artwork-12.w256.webp', 256, ORIGIN),
    ).toBeNull();
  });

  it('maps a default cover stored on another origin to the local copies', () => {
    expect(
      imageRenditionUrl(
        'https://tahti.live/artwork-presets/artwork-12.webp',
        384,
        ORIGIN,
      ),
    ).toBe('/artwork-presets/artwork-12.w384.webp');
  });
});

describe('sameOriginArtworkSrc', () => {
  it('turns a default cover on any origin into the local path', () => {
    expect(
      sameOriginArtworkSrc(
        'https://tahti.live/artwork-presets/artwork-05.webp',
      ),
    ).toBe('/artwork-presets/artwork-05.webp');
    expect(sameOriginArtworkSrc('/artwork-presets/artwork-05.webp')).toBe(
      '/artwork-presets/artwork-05.webp',
    );
  });

  it('leaves every other URL unchanged', () => {
    const cover =
      'https://cdn.tahti.live/tahti/media/a.jpg?X-Amz-Signature=abc';
    expect(sameOriginArtworkSrc(cover)).toBe(cover);
    expect(sameOriginArtworkSrc('https://tahti.live/a.png')).toBe(
      'https://tahti.live/a.png',
    );
  });
});
