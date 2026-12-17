import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { i18n } from '@tahti-player/i18n';

import {
  fetchAuthMe,
  loginRequest,
  loginTotpRequest,
  logoutRequest,
  registerRequest,
  submitForgotPassword,
  submitResetPassword,
  submitSetupPassword,
  type LoginErrorCode,
  type RegisterFieldErrors,
} from '../api/client';
import { setMockSessionUser } from '../api/lazy-mock/mock-session';
import { fetchMeProfile } from '../api/studio-extras/profile';
import type { AuthUser } from '../api/types';
import { markInteractiveSignIn } from '../lib/firstRunLanding';
import { moveTrackFavoritesToLikesWithToast } from '../lib/moveTrackFavoritesToLikes';
import { clearSnapshots } from '../lib/useSnapshotFetch';
import { useThemeStore } from '../plugins/themes/store';
import { useLanguageStore } from './languageStore';
import { rehydrateLibraryForUser, useLibraryStore } from './libraryStore';
import { useSoundLikesStore } from './soundLikesStore';

type AuthState = {
  user: AuthUser | null;
  /**
   * True once `user` came from `/api/auth/me` in this page session. Until
   * then `user` may be the login summary or a persisted copy that lacks
   * `channel` and `storage`, so "has no channel" must not be concluded.
   */
  profileLoaded: boolean;
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  /** Machine-readable reason for the last login `error`, when known. */
  errorCode: LoginErrorCode | null;
  /** Register errors that belong to one form field. */
  fieldErrors: RegisterFieldErrors | null;
  totpChallengeId: string | null;
  refresh: () => Promise<void>;
  login: (
    email: string,
    password: string,
  ) => Promise<{ requiresTotp?: boolean; challengeId?: string }>;
  /** Quiet login used while waiting for email confirmation — no loading/error
   * chrome. Returns `waiting` until the address is verified. */
  tryLoginAfterVerification: (
    email: string,
    password: string,
  ) => Promise<
    | { status: 'signed_in' }
    | { status: 'waiting' }
    | { status: 'totp'; challengeId: string }
  >;
  completeTotp: (code: string) => Promise<void>;
  cancelTotp: () => void;
  register: (input: {
    email: string;
    password: string;
    username: string;
    displayName: string;
    hcaptchaToken?: string;
  }) => Promise<string>;
  setupPassword: (
    token: string,
    password: string,
    email?: string,
  ) => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (
    token: string,
    password: string,
    email?: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
};

let sessionMutationVersion = 0;

/** The `/api/auth/me` check in flight, shared by callers that start one
 * before it answers (the persisted-state rehydrate and AppShell both do on
 * boot). A sign-in or sign-out in between starts a fresh one. */
let refreshInFlight: { version: number; promise: Promise<void> } | null = null;

/** Waits between the retries of `/api/auth/me` right after signing in. */
export const PROFILE_RETRY_DELAYS_MS = [300, 1000, 3000];
/** How often a missing profile is fetched again in the background. */
export const PROFILE_BACKGROUND_RETRY_MS = 30_000;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * `/api/auth/me` with retries on errors (not on 401, which means signed out).
 * Returns `null` when the profile could not be loaded.
 */
async function fetchProfile(): Promise<AuthUser | null> {
  for (let attempt = 0; ; attempt += 1) {
    const { data, meta } = await fetchAuthMe();
    if (data) {
      return data;
    }
    const delay = PROFILE_RETRY_DELAYS_MS[attempt];
    if (!meta.reason || delay === undefined) {
      return null;
    }
    await wait(delay);
  }
}

/** The login response is a summary; keep what a previous full profile of the same user knew. */
function withKnownProfile(
  summary: AuthUser,
  previous: AuthUser | null,
): AuthUser {
  return previous && previous.id === summary.id
    ? { ...previous, ...summary }
    : summary;
}

let backgroundRetry: ReturnType<typeof setTimeout> | null = null;

function stopProfileRetry() {
  if (backgroundRetry) {
    clearTimeout(backgroundRetry);
    backgroundRetry = null;
  }
}

async function afterUserChange(user: AuthUser | null) {
  useThemeStore
    .getState()
    .colorModeForSession(user ? 'signed-in' : 'anonymous');
  clearSnapshots();
  await rehydrateLibraryForUser(user?.id ?? null);
  if (useSoundLikesStore.getState().loadedFor !== (user?.id ?? null)) {
    useSoundLikesStore.getState().reset();
  }
  if (user) {
    void moveTrackFavoritesToLikesWithToast(user.id);
    void fetchMeProfile().then((result) => {
      void useLanguageStore
        .getState()
        .hydrateFromUiLocale(result.data.uiLocale);
    });
  }
  if (user?.username) {
    await useLibraryStore.getState().mergeServerFollowing(user.username);
  }
}

/** What survives a reload in `localStorage`: enough to draw the chrome
 * before `/auth/me` answers, without the email address. */
export function persistedAuthUser(user: AuthUser): AuthUser {
  return {
    id: user.id,
    email: '',
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    roles: user.roles,
    tier: user.tier,
    avatarUrl: user.avatarUrl,
    isMember: user.isMember,
    isBoard: user.isBoard,
    channel: user.channel
      ? { slug: user.channel.slug, state: user.channel.state }
      : user.channel,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      /** Signed in: load the full profile; fall back to the summary only as a placeholder. */
      const applySignedIn = async (summary: AuthUser) => {
        markInteractiveSignIn();
        const profile = await fetchProfile();
        const user = profile ?? withKnownProfile(summary, get().user);
        set({
          user,
          profileLoaded: Boolean(profile),
          loading: false,
          error: null,
          totpChallengeId: null,
        });
        if (profile) {
          stopProfileRetry();
        } else {
          scheduleProfileRetry();
        }
        await afterUserChange(user);
      };

      const scheduleProfileRetry = () => {
        if (backgroundRetry || typeof window === 'undefined') {
          return;
        }
        backgroundRetry = setTimeout(() => {
          backgroundRetry = null;
          if (get().user && !get().profileLoaded) {
            void get().refresh();
          }
        }, PROFILE_BACKGROUND_RETRY_MS);
      };

      const runRefresh = async () => {
        const refreshVersion = sessionMutationVersion;
        set({ loading: true, error: null });
        try {
          const { data, meta } = await fetchAuthMe();
          if (refreshVersion !== sessionMutationVersion) {
            set({ loading: false, hydrated: true });
            return;
          }
          if (data) {
            stopProfileRetry();
            set({
              user: data,
              profileLoaded: true,
              loading: false,
              hydrated: true,
            });
            await afterUserChange(data);
            return;
          }
          // Rehydrate in-memory mock session from persisted zustand user
          if (import.meta.env.VITE_FORCE_MOCK === '1' && get().user) {
            setMockSessionUser(get().user);
            set({ profileLoaded: true, loading: false, hydrated: true });
            await afterUserChange(get().user);
            return;
          }
          if (meta.reason && get().user) {
            set({ profileLoaded: false, loading: false, hydrated: true });
            scheduleProfileRetry();
            return;
          }
          stopProfileRetry();
          set({
            user: null,
            profileLoaded: false,
            loading: false,
            hydrated: true,
          });
          await afterUserChange(null);
        } catch {
          set({ loading: false, hydrated: true });
        }
      };

      return {
        user: null,
        profileLoaded: false,
        hydrated: false,
        loading: false,
        error: null,
        errorCode: null,
        fieldErrors: null,
        totpChallengeId: null,

        clearError: () =>
          set({ error: null, errorCode: null, fieldErrors: null }),

        cancelTotp: () =>
          set({ totpChallengeId: null, error: null, errorCode: null }),

        refresh: () => {
          if (refreshInFlight?.version === sessionMutationVersion) {
            return refreshInFlight.promise;
          }
          const version = sessionMutationVersion;
          const promise = runRefresh().finally(() => {
            if (refreshInFlight?.promise === promise) {
              refreshInFlight = null;
            }
          });
          refreshInFlight = { version, promise };
          return promise;
        },

        login: async (email, password) => {
          sessionMutationVersion += 1;
          set({
            loading: true,
            error: null,
            errorCode: null,
            totpChallengeId: null,
          });
          const result = await loginRequest(email, password);
          if (!result.ok) {
            set({
              loading: false,
              error: result.error,
              errorCode: result.code ?? null,
            });
            throw new Error(result.error);
          }
          if ('requiresTotp' in result && result.requiresTotp) {
            set({
              loading: false,
              error: null,
              totpChallengeId: result.challengeId ?? null,
            });
            return { requiresTotp: true, challengeId: result.challengeId };
          }
          await applySignedIn(result.user);
          return {};
        },

        tryLoginAfterVerification: async (email, password) => {
          const result = await loginRequest(email, password);
          if (!result.ok) {
            return { status: 'waiting' };
          }
          if ('requiresTotp' in result && result.requiresTotp) {
            set({
              totpChallengeId: result.challengeId ?? null,
              error: null,
              errorCode: null,
            });
            return {
              status: 'totp',
              challengeId: result.challengeId ?? '',
            };
          }
          sessionMutationVersion += 1;
          await applySignedIn(result.user);
          return { status: 'signed_in' };
        },

        completeTotp: async (code) => {
          sessionMutationVersion += 1;
          const challengeId = get().totpChallengeId;
          if (!challengeId) {
            set({ error: i18n.t('web:auth.noTotpChallenge') });
            throw new Error('No TOTP challenge');
          }
          set({ loading: true, error: null });
          const result = await loginTotpRequest(challengeId, code);
          if (!result.ok) {
            set({ loading: false, error: result.error });
            throw new Error(result.error);
          }
          await applySignedIn(result.user);
        },

        register: async (input) => {
          set({ loading: true, error: null, fieldErrors: null });
          const result = await registerRequest(input);
          set({ loading: false });
          if (!result.ok) {
            set(
              result.fieldErrors
                ? {
                    error: result.formError ?? null,
                    fieldErrors: result.fieldErrors,
                  }
                : { error: result.error },
            );
            throw new Error(result.error);
          }
          return result.message;
        },

        setupPassword: async (token, password, email) => {
          set({ loading: true, error: null });
          const result = await submitSetupPassword(token, password, email);
          if (!result.ok) {
            set({ loading: false, error: result.error });
            throw new Error(result.error);
          }
          await applySignedIn(result.user);
        },

        forgotPassword: async (email) => {
          set({ loading: true, error: null });
          const message = await submitForgotPassword(email);
          set({ loading: false });
          return message;
        },

        resetPassword: async (token, password, email) => {
          set({ loading: true, error: null });
          const result = await submitResetPassword(token, password, email);
          if (!result.ok) {
            set({ loading: false, error: result.error });
            throw new Error(result.error);
          }
          await applySignedIn(result.user);
        },

        logout: async () => {
          sessionMutationVersion += 1;
          await logoutRequest();
          stopProfileRetry();
          set({
            user: null,
            profileLoaded: false,
            error: null,
            totpChallengeId: null,
          });
          await afterUserChange(null);
        },
      };
    },
    {
      name: 'tahti-web-auth',
      partialize: (s) => ({
        user:
          s.user && import.meta.env.VITE_FORCE_MOCK !== '1'
            ? persistedAuthUser(s.user)
            : s.user,
      }),
      onRehydrateStorage: () => (state) => {
        state?.refresh();
      },
    },
  ),
);
