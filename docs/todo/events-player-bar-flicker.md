# Player bar flickers when moving between event pages

**Status:** partial

Reported 2026-12-16: browsing events and switching back and forth (Events list ↔ an event page, and between events) makes the bottom player bar flicker.

## Found

- Route changes run in one document-wide view transition (`router.tsx`, `defaultViewTransition`). The player bar sits in the `root` group, while the outgoing page is the `route-page` group, which paints above it.
- Reproduced on the mock app with a track playing (Playwright, slowed with `Animation.setPlaybackRate`): the outgoing event page's snapshot paints over the bar, and the play, shuffle and volume controls fade out mid-transition.
- Rapid back-and-forth (second navigation within ~60 ms) is the worst case: the controls disappear for one or two frames and an event card shows across the bar.
- Ruled out: the bar's `backdrop-blur-sm` (removing it changes nothing), and the bar's own cross-fade (the root group already has no animation).

## Done

- `ConnectedPlayerBar` gives the bar `[view-transition-name:player-bar]`, and `packages/tailwind-config/global.css` stops its snapshot animations. The bar now paints as its own group above the page snapshots, so its controls stay solid through the transition.
- e2e `packages/tahti-web/e2e/player-bar-event-navigation.spec.ts`: the bar keeps its name, stays the same node and stays in the viewport across an event round trip. Fails without the class (checked).

## Open

- [ ] Residual: a faint blurred trace of the outgoing page shows through the translucent bar for about 150 ms. Decide whether that is acceptable or whether the bar should be opaque while a transition runs.
- [ ] Check on a real device and in a performance trace (phone layout too, where the bottom nav is also in the frame).
- [ ] Re-check the mobile branch, where the same bar component is used.
