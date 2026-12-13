# Frontend performance audit (round 2)

**Status:** partial

User asked (2026-12-13) for another pass to make tahti-web as lightweight as possible.

Method: production `vite build --sourcemap`; serve `dist` statically; record every JS response in Chromium for a cold visit with `requestIdleCallback` stubbed (so `lib/idleRoutePrefetch.ts` warm-ups don't count); attribute chunk bytes per package from `sourcesContent`; decode source-map mappings to see which declarations of a module actually survive.

Done in Next 51j (0.0.603), cold Listen critical-path JS 2,059 → 1,902 KB raw (660 → 609 KB gzip); Discover 1,900 → 1,817 KB:
- Mock fixtures out of production: live helpers (`channelToPlayable`, `radioToPlayable`, `soundItemToPlayable`, `TAHTI_RADIO_SLUG`, `DEMO_*`) moved from `api/mock.ts` to `api/playables.ts`; `mock-session` builds its follow list lazily; `vite.config.ts` marks `src/api/**/mock*.ts` side-effect free.
- Listen's Add widget dialog loads on first open (`LazyAddListenWidgetDialog`, OAuth return still opens it).
- Radio row Add station dialog (`RadioBrowseDialog`) no longer drags the add-ons store into the shell.
- `RadioView` loads `RadioBookingCalendar` on first open.
- ui `TrackTable` loads dnd-kit only when a table is reorderable (`useReorderDnd`, `PlainTrackRow`), with pointer input held until it arrives.

Left:
- [ ] English catalogue (~350 KB raw) ships in the shell for every language (`languageStore` chunk); split per namespace / route.
- [ ] `TrackContextMenu` (66 KB, Radix dropdown) loads with every track list; load the menu on first open.
- [ ] Three overlay stacks in the shell (`@floating-ui/react`, `@headlessui/react`, `react-aria`, plus Radix in the menu); converge on one.
- [ ] `domMaxFeatures` (82 KB): check whether `domAnimation` covers the layout animations Listen uses.
- [ ] `trackTableLabels` chunk (72 KB, `@tanstack/table-core`) is needed by Listen's radio history table; consider a light list for read-only tables.
