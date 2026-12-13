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

Done in Next 100e, initial `/` JS down to 490.3 KB gzip (budget tightened 536 → 510 KB):
- `settings` locale (30 groups, 10.8 KB raw) and `library` locale (36 groups, 15.2 KB raw) split out of `en_US.json` / `fi_FI.json` into `locales/settings/` and `locales/library/` (`loadSettingsNamespace` on `SettingsView` + lazy `ConnectedSettingsModal`; `loadLibraryNamespace` on `LibraryView`).
- `domMaxFeatures` (82.6 KB raw / 27.1 KB gzip, async off the initial load): confirmed `CardsRowItemMotion` uses `layout={!reduceMotion}`, which requires `domMax` rather than `domAnimation`; keeping `domMax` lazy off the critical path is the right trade-off.
- Overlay stack audit: `@headlessui/react` provides core UI primitives, `@floating-ui/react-dom` provides tooltip positioning, `@radix-ui/react-dropdown-menu` is already lazy-loaded out of the shell via `PlayableTrackContextMenuContent`, and `react-aria` is only referenced as a data-attribute hook inside `sonner`.

Done in Next 100i, initial `/` JS down to 483.9 KB gzip (`languageStore` 124.5 KB gzip, budget tightened 510 → 500 KB):
- Moved ~20.4 KB raw of remaining Settings-exclusive strings (`settingsBody.account` except the 6 `passwordRules` keys, `settingsBody.channel`, `settingsBody.broadcast`, `settingsAddOns`, `remainingCategories*`, `importTutorial`, `themesCategory`, `nameplate`) out of `en_US.json` / `fi_FI.json` into the lazy `settings` namespace; `StudioChannelView` also preloads `loadSettingsNamespace` for `ProfileVisibilitySection`.

Done in Next 100j, initial `/` JS down to 470.4 KB gzip (`languageStore` 110.3 KB gzip, budget tightened 500 → 490 KB):
- Moved 43.7 KB raw across 156 groups out of `en_US.json` / `fi_FI.json` into lazy route/modal namespaces:
  - `settings` (+22 groups, 16.6 KB raw: `pageTour*`, `soulseekCard*`, `themeVisualization`, `hearthisCard*`, `oAuthServiceCard*`, `spotifyCard*`, `googleDriveImport*`, `dspUrlPasteCard`, `serverSetupHelp*`; loaded by `PageTourSpotlight`, `StudioUploadView`, Settings).
  - `library` (+28 groups, 10.2 KB raw: `duplicatesDialog*`, `trackOrganize*`, `playlistImport*`, `backupRestore*`, `playlistView*`, `localPlaylists*`; loaded by `LibraryView`).
  - New `channel` namespace (106 groups, 17.0 KB raw: `channelBlocks`, `channelPagePreview`, `channelSetup`, `channelStage`, `channelLayersPanel`, `artistProfileSections`, `downloadGate`, `trackHero*`, etc.; `loadChannelNamespace` on `ChannelView`, `ArtistView`, `TrackDetailView`, `ModerateChannelView`, `EmbedChannelView`, `StudioChannelView`, `StudioProfileSectionView`, `ChannelSetupDialog`, and Settings).
- Extracted `packages/tahti-web/src/api/api-base.ts` to break the Rollup circular re-export cycle between `fetch-api.ts`, `auth-session-client.ts`, and `http.ts`.

Left:
- [ ] Remaining English catalogue (`web` / `common`) still ships in the shell for every language (`languageStore` chunk, 110.3 KB gzip); split further per route where shared groups can be cleanly isolated.
- [ ] Converging `@headlessui/react` + `@floating-ui/react-dom` + lazy `@radix-ui/react-dropdown-menu` onto one overlay stack (low urgency now that Radix is out of the initial bundle).
