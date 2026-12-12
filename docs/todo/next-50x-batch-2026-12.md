# Next 50x (2026-12-12)

**Status:** partial

Player `feat/next-50x`, org `feat/next-50x` (tahti-org#1243, stacked on #1242).

## Done

1. Esc on an event or track page goes back to the listing it was opened from, filters included (`useEscapeBack`); inert on a direct link, while typing, or with a dialog, menu or popup open (todo from 2026-12-12 folded).
2. Discover: Latest DJ sets widget (opt-in from Add widget), DJ_SET only, genre filter applies (user request 2026-12-12).
3. Org: Klubitus listings carry their lineup (description parse; 10 of 14 live week-51 pages give clean names, the rest none).
4. Production waveforms: the remaining null peaks are 42 PENDING tracks in DRAFT releases and one Sound, none with audio; nothing to backfill.

## Left

1. [ ] Scroll position on Esc/back: the router has no scroll restoration, so the listing reopens at the top; needs `scrollRestoration` + ids on the two `<main>` scrollers, checked against `RouteTransition`.
2. [ ] Carried from 50w/50v: Facebook Pages + tokens into `stack.env`; signed-in live checks, yaniho write token, board impersonation turnaround target.
