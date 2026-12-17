import type { AvatarTheme } from '../../lib/avatarTheme';
import { webT } from '../../lib/webT';
import type { FetchMeta } from '.././client';
import {
  allowMockFallback,
  apiErrorMeta,
  isForceMock,
  mockFallbackMeta,
} from '.././mode';
import { requestJson } from '.././request-json';
import { setMockFreeSubscriptionsEnabled } from '../lazy-mock/mock-profile-preferences';
import { getMockSessionUser } from '../lazy-mock/mock-session';

export type LogoPlacement = 'AVATAR' | 'COVER' | 'BOTH';

export type ProfileFields = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  /** Optional longer-form history, shown expanded below the short bio. */
  fullBio?: string | null;
  avatarUrl?: string | null;
  /** Fill drawn in place of a missing avatar image; null uses the
   * generated placeholder. */
  avatarTheme?: AvatarTheme | null;
  tipJarUrl: string | null;
  pronouns: string | null;
  chatEnabled: boolean;
  freeSubscriptionsEnabled: boolean;
  artistKind?: 'SINGLE' | 'COLLECTIVE';
  /** ISO 3166-1 alpha-2, e.g. 'FI'. */
  countryCode?: string | null;
  defaultLocation?: string | null;
  showJoinDate?: boolean;
  showFollowers?: boolean;
  showFollowing?: boolean;
  /** Lists the tracks this user liked on their public profile. */
  showLikes?: boolean;
  showDailyListeners?: boolean;
  /** False hides the share button on the channel page for every visitor. */
  showShareButton?: boolean;
  showPlaysTotal?: boolean;
  showPlaysToday?: boolean;
  showPlaysYesterday?: boolean;
  showDownloads?: boolean;
  /** Handles for cross-posting/import sources — e.g. { hearthisAt: 'myhandle' }. */
  socialLinks?: Record<string, string> | null;
  /** Short Link page config (own links, curated sounds/sets, playMode). */
  linkPage?: import('../link-page').LinkPageConfig;
  /** Wide banner behind the artist page header. */
  backdropUrl?: string | null;
  logoUrl?: string | null;
  logoPlacement?: LogoPlacement | null;
  newsFeedUrl?: string | null;
  nameplateText?: string | null;
  nameplateColor?: string | null;
  /** Shows the header card (avatar, name, stats) on the channel page. */
  showPageHero?: boolean;
  /** Names this user in the annual grant report; off publishes them as
   * "Channel #<member number>" instead. Defaults to true on the API. */
  publicAttribution?: boolean;
  /** Preferred UI language for API notifications (`en` | `fi`). Null = auto. */
  uiLocale?: 'en' | 'fi' | null;
};

const mockProfileDefaults: ProfileFields = {
  id: 'user-mock',
  username: 'demo',
  displayName: 'Demo Artist',
  bio: 'Mock bio for Nuclear studio channel settings.',
  fullBio: null,
  avatarUrl: null,
  tipJarUrl: null,
  pronouns: null,
  chatEnabled: true,
  freeSubscriptionsEnabled: true,
  artistKind: 'SINGLE',
  countryCode: null,
  defaultLocation: null,
  showJoinDate: true,
  showFollowers: true,
  showFollowing: false,
  showLikes: true,
  showDailyListeners: true,
  showPlaysTotal: true,
  showPlaysToday: false,
  showPlaysYesterday: false,
  showDownloads: false,
  socialLinks: {},
  publicAttribution: true,
};

let mockProfileEdits: Partial<ProfileFields> = {};

/** The signed-in mock user owns the profile, so the Studio designer and the
 * public channel page (`mockChannel(username)`) show the same name. */
function currentMockProfile(): ProfileFields {
  const user = getMockSessionUser();
  const identity: Partial<ProfileFields> = user
    ? { id: user.id, username: user.username, displayName: user.displayName }
    : {};
  return { ...mockProfileDefaults, ...identity, ...mockProfileEdits };
}

export async function fetchMeProfile(): Promise<{
  data: ProfileFields;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: currentMockProfile(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ProfileFields>('/api/me/profile');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    if (allowMockFallback()) {
      return {
        data: { ...currentMockProfile(), username: 'unknown' },
        meta: mockFallbackMeta(err),
      };
    }
    return {
      data: {
        id: '',
        username: 'unknown',
        displayName: '',
        bio: '',
        fullBio: null,
        avatarUrl: null,
        tipJarUrl: null,
        pronouns: null,
        chatEnabled: false,
        freeSubscriptionsEnabled: false,
        artistKind: 'SINGLE',
        countryCode: null,
        defaultLocation: null,
        showJoinDate: false,
        showFollowers: false,
        showFollowing: false,
        showLikes: false,
        showDailyListeners: false,
        showPlaysTotal: false,
        showPlaysToday: false,
        showPlaysYesterday: false,
        showDownloads: false,
        socialLinks: {},
      },
      meta: apiErrorMeta(err),
    };
  }
}

/** Only fields with a nullable API schema accept `null`; send '' to clear the others. */
type NonNullableProfileField = 'bio' | 'tipJarUrl' | 'newsFeedUrl';

export type ProfilePatch = Partial<
  Pick<
    ProfileFields,
    | 'displayName'
    | 'fullBio'
    | 'pronouns'
    | 'chatEnabled'
    | 'freeSubscriptionsEnabled'
    | 'artistKind'
    | 'countryCode'
    | 'defaultLocation'
    | 'showJoinDate'
    | 'showFollowers'
    | 'showFollowing'
    | 'showLikes'
    | 'showDailyListeners'
    | 'showShareButton'
    | 'showPlaysTotal'
    | 'showPlaysToday'
    | 'showPlaysYesterday'
    | 'showDownloads'
    | 'socialLinks'
    | 'linkPage'
    | 'nameplateText'
    | 'nameplateColor'
    | 'showPageHero'
    | 'publicAttribution'
    | 'avatarTheme'
    | 'uiLocale'
  > &
    Record<NonNullableProfileField, string>
>;

export async function patchMeProfile(
  patch: ProfilePatch,
): Promise<{ ok: true; data: ProfileFields } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockProfileEdits = { ...mockProfileEdits, ...patch };
    const profile = currentMockProfile();
    if (patch.freeSubscriptionsEnabled !== undefined) {
      setMockFreeSubscriptionsEnabled(
        profile.username,
        patch.freeSubscriptionsEnabled,
      );
    }
    return { ok: true, data: profile };
  }
  try {
    const { data } = await requestJson<ProfileFields>('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.saveFailed'),
    };
  }
}

// ── Posts + newsletter ──────────────────────────────────────────────────────
