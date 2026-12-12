/** Signed-out pages a fresh sign-in should leave once the session exists. */
const SIGN_IN_PAGES = new Set(['/verify', '/join', '/login']);

let interactiveSignInPending = false;

/** Called when the user signs in through a form in this tab (password,
 * TOTP, invite link), as opposed to a session restored on page load. */
export function markInteractiveSignIn() {
  interactiveSignInPending = true;
}

export function takeInteractiveSignIn(): boolean {
  const pending = interactiveSignInPending;
  interactiveSignInPending = false;
  return pending;
}

/** Whether the landing decision for `pathname` depends on the track count. */
export function needsTrackCount(pathname: string, isArtist: boolean): boolean {
  return isArtist && pathname === '/';
}

/**
 * Where to send the user right after an interactive sign-in, or `null` to
 * stay. A sign-in started from a signed-out page (verify, join, login) leaves
 * it for Studio (artists) or Listen. An artist without tracks who signs in on
 * Listen goes to Studio, where the first-run card waits. A sign-in on any
 * other page stays there: the user came for that page.
 */
export function landingAfterSignIn({
  isArtist,
  hasTracks,
  pathname,
}: {
  isArtist: boolean;
  hasTracks: boolean | null;
  pathname: string;
}): '/studio' | '/' | null {
  if (SIGN_IN_PAGES.has(pathname)) {
    return isArtist ? '/studio' : '/';
  }
  if (needsTrackCount(pathname, isArtist) && hasTracks === false) {
    return '/studio';
  }
  return null;
}

export type FirstRunChecklist = {
  hasProfile: boolean;
  hasFirstTrack: boolean;
  hasGoneLive: boolean;
};

/** Profile / first track / go-live progress for the Studio first-run card. */
export function firstRunChecklist({
  avatarUrl,
  soundCount,
  goneLiveAt,
  recentBroadcastCount = 0,
}: {
  avatarUrl?: string | null;
  soundCount: number;
  goneLiveAt?: string | null;
  recentBroadcastCount?: number;
}): FirstRunChecklist {
  return {
    hasProfile: Boolean(avatarUrl?.trim()),
    hasFirstTrack: soundCount > 0,
    hasGoneLive: Boolean(goneLiveAt) || recentBroadcastCount > 0,
  };
}

/** Profile and first track are the setup; going live is optional and lives
 * on in the channel manager, so it never keeps the card up. */
export function isFirstRunComplete(checklist: FirstRunChecklist): boolean {
  return checklist.hasProfile && checklist.hasFirstTrack;
}

/** Show the card once discography has loaded and profile or first track is
 * still open. */
export function showFirstRunCard(
  checklist: FirstRunChecklist,
  discographyLoaded: boolean,
): boolean {
  return discographyLoaded && !isFirstRunComplete(checklist);
}
