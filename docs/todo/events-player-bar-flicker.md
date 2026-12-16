# Player bar flickers when moving between event pages

**Status:** open

Reported 2026-12-16: browsing events and switching back and forth (Events list ↔ an event page, and between events) makes the bottom player bar flicker.

## Known so far

- `ConnectedPlayerBar` mounts once per layout in `components/AppShell.tsx` (phone branch and desktop branch). Route changes alone shouldn't remount it.
- `AppShell` switches `fullBleedRoute` classes and `MAIN_PANE_INSET` per route. Event pages use `EventBannerBackdrop` (render loop via `visibleRenderLoop`) and the CSS `tahti-event-backdrop-drift` animation with blur. The page cross-fade from #2418 (view transitions) also runs on every navigation.
- Likely causes to check, in order: (1) the view-transition snapshot includes the player bar, so it fades with the page; it should get its own `view-transition-name` or be excluded; (2) the full-bleed event layout changes the bar's container or stacking, so it repaints or jumps; (3) `playerBarVisible` toggles briefly during the route change; (4) the blurred backdrop layer is promoted or demoted under the bar.

## Plan

1. [ ] Reproduce on the mock app (`VITE_FORCE_MOCK=1 pnpm dev:tahti`) with a track playing. Record a performance trace with screenshots while clicking list → event → back.
2. [ ] Fix the cause found (likely `view-transition-name: player-bar` plus a no-op animation for that group).
3. [ ] Add an e2e check: the bar's element stays the same node, and stays visible, across event navigation.
