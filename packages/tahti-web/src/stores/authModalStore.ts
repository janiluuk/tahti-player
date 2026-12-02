import { create } from 'zustand';

import type { OAuthErrorCode } from '../api/oauth';
import type { ArtistKind } from '../lib/pendingArtistKind';

export type AuthModalMode = 'login' | 'join';

export type JoinAccountKind = ArtistKind | 'LISTENER';

type AuthModalState = {
  isOpen: boolean;
  mode: AuthModalMode;
  /** Set when a Google/Facebook sign-in came back with an error. */
  oauthError: OAuthErrorCode | null;
  /** Account type the Join form starts on, e.g. from `/join?as=artist`. */
  joinKind: JoinAccountKind | null;
  open: (
    mode?: AuthModalMode,
    options?: { joinKind?: JoinAccountKind },
  ) => void;
  openWithOAuthError: (code: OAuthErrorCode) => void;
  close: () => void;
  setMode: (mode: AuthModalMode) => void;
};

export const useAuthModalStore = create<AuthModalState>((set) => ({
  isOpen: false,
  mode: 'login',
  oauthError: null,
  joinKind: null,
  open: (mode = 'login', options) =>
    set({
      isOpen: true,
      mode,
      oauthError: null,
      joinKind: options?.joinKind ?? null,
    }),
  openWithOAuthError: (code) =>
    set({ isOpen: true, mode: 'login', oauthError: code, joinKind: null }),
  close: () => set({ isOpen: false, oauthError: null }),
  setMode: (mode) => set({ mode, oauthError: null }),
}));
