# i18n-studio-namespace-split

**Status:** partial

Next 40 item 8 (`next-40-batch-2026-12.md`). Move Studio-only strings out of the `web` namespace into `studio` (`packages/i18n/src/locales/studio/{en_US,fi_FI}.json`), one coherent view per PR.

## Scaffolding (already on master)

- `studio` namespace + lazy backend: `packages/i18n/src/lazyLocales.ts` (`STUDIO_NAMESPACE`), `loadStudioNamespace()`.
- Studio routes load it with their chunk: `withStudioStrings` in `packages/tahti-web/src/router/router-lazy-views.ts`; vitest setup and Storybook preload it.
- Other locales fall back to English `studio` strings (`fallbackLng`).
- Studio keys read as `useTranslation('studio')`; a `web` key from the same file needs a second `useTranslation('web')` (typed `t` rejects `web:` prefixes).
- `studio:` keys outside `views/studio/` + `api/studio/` are flagged by `listStudioKeyUsesOutsideStudio` (`packages/i18n/scripts/unusedWebKeys.mjs`) — only move keys whose every reader loads the namespace first.

## Shipped slices

- `studioFans` (16 keys: title, subtitle, ariaLabel, tabChat, posts/newsletter/memberships/store/earnings/grantAppeal Title+Description) → `studio:studioFans.*`, read by `StudioFansView`. Test: `StudioFansView.test.tsx`, `locales.test.ts`.

## Left (still in `web`; ~460 keys)

Exclusive to a Studio view (move next, one view per PR):

- `studioGoLive` (3) + go-live keys inside `studioStringsBatch37` → `StudioGoLiveView`, `go-live/useGoLiveState.ts`
- `studioShows` (22) → `StudioShowsView`
- `studioStripe` (17) → `StudioStripeView`
- `studioBranding` (6), `studioBrandingView` (5) → `StudioBrandingView`
- `studioStash` (16), `studioStashViewLabels` (1) → `StudioStashView`; also embedded in the listener `LibraryView`, so it needs `loadStudioNamespace()` there first
- `studioEditorList` (35) → `StudioEditorListView`; also read by `lib/historyStats.ts`, `lib/nativeLibrary.ts`, `AdminContentView` (shared; keep those on `web` or split)
- `studioReleases` (38) → `StudioReleasesView`, `ReleaseOpsPanel`; `lib/releaseLabels.ts` also reads it
- `studioGroups` (93) → Studio group views; also `components/GroupsDirectory.tsx`, `lib/groupPeople.ts` (listener side)
- `studioStatsText` (25), `studioMoneyText` (15)

Shared with non-Studio code (decide per key, may stay in `web`):

- `studio` (38: Studio nav / hub copy used by `StudioNav`, `mapScreens`, `flowDiagrams`, `purchase-tiers`, plugins)
- `studioStringsBatch37` (38), `studioStringsBatch38` (27; read by `api/*` error helpers and `lib/putWithProgress.ts`)
- `studioProfileView` (21), `studioChannelView` (13) via `lib/studioSectionCopy.ts`, `ArtistPanel`
- `studioGate*`, `studioNav*`, `studioSoundRowMenu*`, `studioCollectionMoreMenu*`, `studioRadioSubmissionPanel*` — components under `src/components/`, rendered outside Studio routes
- `studioGovernanceView` (6, `GovernanceGuideView`), `studioProfile` (3, `ArtistProfileLivePreview`), `studioEventCreateViewStates` (7, `EventForm`), `uxFollowupsStudio` (8, `DesignerToolbar`)

Measure the `web` language chunk (gzip) before/after the next bigger move; the admin split took `/` initial JS from 577.5 to 550.1 KB gzip.
