import type { LooseColorScheme } from '../lib/colorScheme';
import type { SmartLinkTrack } from './release-download';

/** Composition of the public `/r/$slug` page. */
export type SmartLinkPageLayoutId =
  'classic' | 'split' | 'immersive' | 'editorial';

export type SmartLinkView = {
  release: {
    id: string;
    title: string;
    type?: string;
    artworkUrl?: string | null;
    visualPreset?: string | null;
    slideshowImages?: string[];
    galleryMode?: string | null;
    releaseDate?: string | null;
    genre?: string | null;
    description?: string | null;
    smartLinkSlug?: string;
    showPoweredByFooter?: boolean;
    /** Resolved from colorSchemeJson / paletteJson on the API. */
    colorScheme?: LooseColorScheme | null;
    /** Optional Studio layout override when the picker ships. */
    pageLayout?: SmartLinkPageLayoutId | null;
    tracks?: SmartLinkTrack[];
    pLine?: string | null;
    cLine?: string | null;
    musicbrainzUrl?: string | null;
    discogsUrl?: string | null;
  };
  artist: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
  featuredCollections: Array<{
    slug: string;
    name: string;
    coverUrl?: string | null;
    itemCount?: number;
    url?: string;
  }>;
  profileUrl: string;
  releaseUrl: string;
  targets: Record<string, string>;
  embedUrl: string;
};
