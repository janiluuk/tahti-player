import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from '.././client';
import { isStudioMock } from '.././mode';
import { requestJson } from '.././request-json';
import { failMeta } from './shared';

export type BandcampAlbum = {
  id: string;
  title: string;
  url: string;
  artistName?: string | null;
  type?: 'ALBUM' | 'EP' | 'SINGLE' | string;
  releaseDate?: string | null;
  coverUrl?: string | null;
  trackCount?: number;
};

export async function fetchBandcampAlbums(): Promise<{
  data: BandcampAlbum[];
  connected: boolean;
  message?: string;
  importAvailable?: boolean;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: [
        {
          id: 'bc-mock-1',
          title: 'Night Signals',
          url: 'https://mockartist.bandcamp.com/album/night-signals',
          artistName: 'Mock Artist',
          type: 'ALBUM',
          releaseDate: '2026-01-20',
          trackCount: 8,
        },
      ],
      connected: true,
      importAvailable: true,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<{
      albums?: BandcampAlbum[];
      message?: string;
      importAvailable?: boolean;
    }>('/api/me/bandcamp/albums');
    return {
      data: data.albums ?? [],
      connected: true,
      message: data.message,
      importAvailable: data.importAvailable ?? false,
      meta: { source: 'api' },
    };
  } catch (err) {
    return {
      data: [],
      connected: false,
      importAvailable: false,
      meta: failMeta(err),
    };
  }
}

export async function importBandcampAlbum(
  album: BandcampAlbum,
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  if (isStudioMock()) {
    return { ok: true, count: album.trackCount ?? 0 };
  }
  // Catalog honesty: GET /api/me/import-plugins marks bandcamp import:false —
  // there is no /api/v1/imports/bandcamp/add route until Bandcamp API v1 lands.
  void album;
  return {
    ok: false,
    error: i18n.t('web:apiErrors.bandcampAlbumImportIsNotAvailable'),
  };
}
