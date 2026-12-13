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

Done in Next 100c (0.0.607), initial `/` JS down to 504.3 KB gzip (budget 536 KB):
- `RadioTrackTable` replaced `@tanstack/table-core` `TrackTable` with a lightweight semantic table (drops `trackTableLabels` 74 KB out of Listen/Radio).
- `discover` English locale split out of the initial `i18n` bundle (`loadDiscoverNamespace` on Discover/Events/Groups/PluginStore).
- `PlayableTrackContextMenu` lazy-loads `PlayableTrackContextMenuContent` (Radix dropdown + playlist picker) on first hover/focus/click.

Done in Next 100d (0.0.608), initial `/` JS down to 497.8 KB gzip (under 500 KB):
- `governance` locale (74 groups, 20.2 KB raw / 7.1 KB gzip) split out of `en_US.json` / `fi_FI.json` into `locales/governance/` (`loadGovernanceNamespace` on Governance, Transparency, and Admin Governance routes).

Left:
- [ ] Remaining English catalogue (`web` / `common`) still ships in the shell for every language (`languageStore` chunk); split further per route.
- [ ] Three overlay stacks in the shell (`@floating-ui/react`, `@headlessui/react`, `react-aria`, plus Radix in the menu); converge on one.
- [ ] `domMaxFeatures` (82 KB): check whether `domAnimation` covers the layout animations Listen uses.
