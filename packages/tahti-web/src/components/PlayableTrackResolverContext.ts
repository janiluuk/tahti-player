import { createContext } from 'react';

import type { Track } from '@tahti-player/model';

import type { TahtiPlayable } from '../api/types';

export const PlayableTrackResolverContext = createContext<
  (track: Track) => TahtiPlayable | null
>(() => null);
