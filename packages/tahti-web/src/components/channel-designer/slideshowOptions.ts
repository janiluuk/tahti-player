import type { ParseKeys, TFunction } from '@tahti-player/i18n';

import type { ChannelGalleryMode } from '../../api/channel-gallery';

export const HEADER_MEDIA_TYPES = [
  'video/mp4',
  'video/webm',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

export function galleryModes(
  t: TFunction<['web', 'channel']>,
): Array<{ id: ChannelGalleryMode; label: string }> {
  return [
    { id: 'NONE', label: t('channel:slideshowOptions.none') },
    {
      id: 'STATIC_SLIDESHOW',
      label: t('channel:slideshowOptions.staticSlideshow'),
    },
    {
      id: 'TWISTED_WAVE_GLSL',
      label: t('channel:slideshowOptions.twistedWaveWebgl'),
    },
    {
      id: 'ZOOM_BLUR_GLSL',
      label: t('channel:slideshowOptions.cinematicZoomBlurWebgl'),
    },
    {
      id: 'RGB_SHIFT_GLSL',
      label: t('channel:slideshowOptions.rgbShiftStripWebgl'),
    },
    {
      id: 'POSTER_WALL_GLSL',
      label: t('channel:slideshowOptions.posterScrollWallWebgl'),
    },
    {
      id: 'SHATTER_CAROUSEL_GLSL',
      label: t('channel:slideshowOptions.shatterCarouselWebgl'),
    },
  ];
}

export const SLIDESHOW_PRESETS = [
  ['FADE', 'channel:slideshowOptionsBatch34.fade'],
  ['ZOOM', 'channel:slideshowOptionsBatch34.zoom'],
  ['PAN', 'channel:slideshowOptionsBatch34.pan'],
  ['BLUR_CROSS', 'channel:slideshowOptionsBatch34.blurCrossfade'],
  ['PARTICLE_DISSOLVE', 'channel:slideshowOptionsBatch34.particleDissolve'],
  ['GLITCH_WIPE', 'channel:slideshowOptionsBatch34.glitchWipe'],
  ['CUBE_FLIP', 'channel:slideshowOptionsBatch34.cubeFlip'],
  ['LIQUID_DISTORTION', 'channel:slideshowOptionsBatch34.liquidDistortion'],
] as const satisfies ReadonlyArray<
  readonly [string, `channel:${ParseKeys<'channel'>}`]
>;

/** Gallery images are kept as newline-separated text; this is the list. */
export const splitGalleryImages = (text: string) =>
  text
    .split(/\r?\n/)
    .map((image) => image.trim())
    .filter(Boolean);
