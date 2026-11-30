import { imageRenditionUrl } from './imageRenditions';

const ORIGIN = 'https://cdn.example';

describe('imageRenditionUrl', () => {
  it('appends the width suffix for public images on the media host', () => {
    expect(
      imageRenditionUrl(`${ORIGIN}/tahti/avatars/me/a.JPG`, 256, ORIGIN),
    ).toBe(`${ORIGIN}/tahti/avatars/me/a.JPG.w256.webp`);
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
});
