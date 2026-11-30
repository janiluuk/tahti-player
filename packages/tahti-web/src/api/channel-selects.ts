import {
  selectsChannelTracks,
  TAHTI_SELECTS_SLUG,
  type SelectsGalleryTrack,
} from '../lib/tahtiSelectsTracks';
import { getJson } from './client-request';
import type { ChannelSoundItem } from './types';

export async function withSelectsGalleryTracks(
  slug: string,
  items: ChannelSoundItem[],
): Promise<ChannelSoundItem[]> {
  if (slug !== TAHTI_SELECTS_SLUG) {
    return items;
  }
  try {
    const gallery = await getJson<{ items: SelectsGalleryTrack[] }>(
      '/api/v1/tahti-selects/gallery',
    );
    return [...items, ...selectsChannelTracks(items, gallery.items)];
  } catch {
    return items;
  }
}
