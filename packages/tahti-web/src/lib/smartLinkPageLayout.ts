import type { SmartLinkPageLayoutId } from '../api/smart-link-types';
import type { LooseColorScheme } from './colorScheme';

export type { SmartLinkPageLayoutId };

export type SmartLinkPageLook = {
  id: SmartLinkPageLayoutId;
  /** Outer page shell width / arrangement. */
  shellClassName: string;
  /** Optional full-bleed cover behind the header (immersive). */
  immersiveCover: boolean;
  /** DSP links as a dense grid instead of a stacked list. */
  dspGrid: boolean;
  /** Fallback colour wash when the release has no scheme of its own. */
  colorScheme: LooseColorScheme;
};

const LAYOUTS: Record<SmartLinkPageLayoutId, SmartLinkPageLook> = {
  classic: {
    id: 'classic',
    shellClassName:
      'relative isolate mx-auto flex w-full max-w-5xl flex-col gap-6 px-1 pb-10 sm:px-2',
    immersiveCover: false,
    dspGrid: false,
    colorScheme: {
      accent: '#94A3B8',
      highlight: '#CBD5E1',
      bg: '#0B0F14',
      text: '#E8EEF5',
      muted: '#64748B',
    },
  },
  split: {
    id: 'split',
    shellClassName:
      'relative isolate mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 pb-10 sm:px-2 lg:grid lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)] lg:items-start lg:gap-8',
    immersiveCover: false,
    dspGrid: false,
    colorScheme: {
      accent: '#22D3EE',
      highlight: '#A78BFA',
      bg: '#0B1220',
      text: '#F8FAFC',
      muted: '#64748B',
    },
  },
  immersive: {
    id: 'immersive',
    shellClassName:
      'relative isolate mx-auto flex w-full max-w-5xl flex-col gap-6 px-1 pb-10 sm:px-2',
    immersiveCover: true,
    dspGrid: true,
    colorScheme: {
      accent: '#F97316',
      highlight: '#FBBF24',
      bg: '#120B08',
      text: '#FFF7ED',
      muted: '#9A3412',
    },
  },
  editorial: {
    id: 'editorial',
    shellClassName:
      'relative isolate mx-auto flex w-full max-w-6xl flex-col gap-8 px-1 pb-10 sm:px-2',
    immersiveCover: false,
    dspGrid: true,
    colorScheme: {
      accent: '#FFB020',
      highlight: '#35D6C4',
      bg: '#0A0E1A',
      text: '#F5F7FC',
      muted: '#64748B',
    },
  },
};

const LAYOUT_ORDER: SmartLinkPageLayoutId[] = [
  'classic',
  'split',
  'immersive',
  'editorial',
];

/** Demo / seeded beta artists carry `[BETA]` in the display name. */
export function isBetaArtistDisplayName(
  displayName: string | null | undefined,
): boolean {
  return /\[[\s]*BETA[\s]*\]/i.test(displayName ?? '');
}

function hashSeed(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Stable layout for a release. Beta artists rotate across the four looks so
 * consecutive releases do not share one composition; everyone else gets the
 * wide split page (full width on large screens). */
export function smartLinkPageLookFor(options: {
  releaseId: string;
  artistDisplayName?: string | null;
  /** Studio / API override when a layout picker ships. */
  layoutId?: SmartLinkPageLayoutId | null;
}): SmartLinkPageLook {
  if (options.layoutId && LAYOUTS[options.layoutId]) {
    return LAYOUTS[options.layoutId];
  }
  if (isBetaArtistDisplayName(options.artistDisplayName)) {
    const id = LAYOUT_ORDER[hashSeed(options.releaseId) % LAYOUT_ORDER.length]!;
    return LAYOUTS[id];
  }
  return LAYOUTS.split;
}

export function smartLinkPageLookById(
  id: SmartLinkPageLayoutId,
): SmartLinkPageLook {
  return LAYOUTS[id];
}

export const SMART_LINK_PAGE_LAYOUT_IDS = LAYOUT_ORDER;
