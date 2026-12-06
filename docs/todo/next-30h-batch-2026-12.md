# Next 30h leftovers (2026-12-06)

**Status:** open

The 30 shipped slices are in `HISTORY.md` (Next 30h, 0.0.539). Found by the
same sweep, not fixed yet:

- `/transparency` at 360 px: History and Resolutions links fail axe target-size.
- `/studio/audience`, `/studio/revenue`, `/studio/stripe` at 360 px (Finnish):
  income table squashes the “Fanitilaus — Supporter” source cell.
- `/admin/monitoring` at 360 px (Finnish): the “open full dashboard” link is
  clipped.

## Checked, not bugs

- Signed-out pages read ICY titles from radio streams (CORS errors in a fresh
  browser): reads a few KB, cancels, and caches unreadable stations.
- `/more` diagram zoom controls at 768 px: did not reproduce on a rerun.
- Keyboard Tab pass over 244 routes: everything else shows a ring; the
  event/party form inputs flagged by the crawler do have `focus-visible` rings.
- Decorative blurred avatar wash in `DirectoryArtistCardGrid` stays a plain
  `aria-hidden` `<img>` (already falls back to placeholder art).
- Hidden duplicate cover links (`aria-hidden`, `tabindex=-1`) on playlists and
  Discover are deliberate.
