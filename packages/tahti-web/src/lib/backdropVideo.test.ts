import {
  backdropVideoPoster,
  backdropVideoSources,
  preferredBackdropVideoHeight,
} from './backdropVideo';

const ORIGIN = 'https://cdn.example';
const VIDEO = `${ORIGIN}/tahti/channel-backdrops/me/loop.mov`;

describe('backdropVideoSources', () => {
  it('tries the copy that fits, the smaller copy, then the original', () => {
    expect(
      backdropVideoSources(VIDEO, { preferHeight: 1080, mediaOrigin: ORIGIN }),
    ).toEqual([
      { src: `${VIDEO}.h1080.mp4`, type: 'video/mp4' },
      { src: `${VIDEO}.h720.mp4`, type: 'video/mp4' },
      { src: VIDEO },
    ]);
    expect(
      backdropVideoSources(VIDEO, { mediaOrigin: ORIGIN }).map((s) => s.src),
    ).toEqual([`${VIDEO}.h720.mp4`, VIDEO]);
  });

  it('plays other hosts and presigned links as they are', () => {
    const external = 'https://videos.example/loop.mp4';
    expect(backdropVideoSources(external, { mediaOrigin: ORIGIN })).toEqual([
      { src: external },
    ]);
    const signed = `${VIDEO}?X-Amz-Signature=x`;
    expect(backdropVideoSources(signed, { mediaOrigin: ORIGIN })).toEqual([
      { src: signed },
    ]);
    expect(backdropVideoSources(null)).toEqual([]);
  });

  it('gives a poster only for transcoded uploads', () => {
    expect(backdropVideoPoster(VIDEO, ORIGIN)).toBe(`${VIDEO}.poster.jpg`);
    expect(
      backdropVideoPoster(`${ORIGIN}/tahti/a.png`, ORIGIN),
    ).toBeUndefined();
  });
});

describe('preferredBackdropVideoHeight', () => {
  it('uses 1080 on large screens with a fast connection', () => {
    expect(preferredBackdropVideoHeight(1440, 2)).toBe(1080);
    expect(preferredBackdropVideoHeight(390, 3)).toBe(720);
  });

  it('stays at 720 when saving data or on a slow link', () => {
    expect(preferredBackdropVideoHeight(1920, 2, { saveData: true })).toBe(720);
    expect(preferredBackdropVideoHeight(1920, 2, { effectiveType: '3g' })).toBe(
      720,
    );
  });
});
