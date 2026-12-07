# Next 50m batch (2026-12-06)

**Status:** partial

"Continue with next 50 todo items from partial work" after Next 50l (#2306,
0.0.549). Takes over every open row of the 50l map (that file is folded into
HISTORY and deleted) plus two items the user queued mid-run. Player PR only:
the five tahti-org rows stay open until the user asks for org work.

## A. Queued by the user mid-run

1. [~] `android-ci-build` — code builds since #2283; signing failed on a password/keystore mismatch. New keystore made from the `.env` password at `~/.tahti-android/tahti-release.p12` (alias `tahti`). Setting the repo secrets was refused by the agent's permission guard; the user runs:
   `P=$(grep '^ANDROID_KEYSTORE_PASSWORD=' .env | cut -d= -f2-); base64 -w0 ~/.tahti-android/tahti-release.p12 | gh secret set ANDROID_KEYSTORE_BASE64 -R janiluuk/tahti-player; for n in ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_PASSWORD; do printf %s "$P" | gh secret set $n -R janiluuk/tahti-player; done; printf tahti | gh secret set ANDROID_KEY_ALIAS -R janiluuk/tahti-player`
   then `gh workflow run release-android.yml -R janiluuk/tahti-player -f publish=false`.
2. [x] `release-without-typed-tag` — Release Player and Android APK dispatch default to the newest `player@X.Y.Z` tag (`resolve-tag` job); `tahti-ops release prepare` with no version releases the next patch (`patch|minor|major` also accepted).

## B. Finish partial leaves (carried from 50l)

3. [x] `raw-fetch-allowlist-shrink-batch5` — `distribution`, `user-media`, `announcements` local helpers → shared `requestJson`
4. [x] `raw-fetch-allowlist-shrink-batch6` — `rss-feed` → `requestJson` (allowlist 46 → 42)
5. [x] `auth-refresh-tokens-allowlist-note` — leaf names the 50m conversions
6. [ ] `i18n-web-residual-group-sweep` — move one residual `web` group (not started; needs a group whose readers are all in one namespace)
7. [ ] `i18n-fi-parity` — after 6
8. [ ] `bundle-budget-remeasure` — needs the next master `web-dist` number
9. [x] `studio-sounds-home-unify-skip-note` — already deferred in the leaf (50j)
10. [x] `yaniho-dj-set-series-style` — Studio collection ⋮ menu: **Mark as DJ set series** for playlists named like sets (`StudioCollectionMoreMenu.test.tsx`); Yaniho can fix `sets` / `yaniho-2026-sets` without ops
11. [x] `discover-events-gallery-client-doc` — leaf already reduced to deploy + live post (50k)
12. [x] `image-original-recrop-cors-doc` — leaf already points at `tahti-ops check minio-cors`

## C. Org (authorized 2026-12-07 — already landed or covered)

13. [x] `org-news-seed-governing-members` — still a live seed; not a code gap (listings-news leaf)
14. [x] `org-support-contact-feedback-assert` — support contact OpenAPI + routes already on main (next-30b)
15. [x] `org-openapi-support-contact-schema` — `openApiBody(SupportContactSchema)` shipped next-30b
16. [x] `org-csrf-report-mode-env-comment` — `stack.env.example` triad assert shipped next-50k
17. [x] `org-retention-worker-spike-doc` — `docs/technical/listen-event-retention.md` already exists; worker build is next-40 leftover

## D. Listen / Studio / Discover polish

18. [x] `home-news-fromTahti-fi` — `HomeNews.test.tsx` asserts **Mitä täällä tapahtuu?** in Finnish
19. [x] `admin-news-cover-preview` — `MediaArtwork` thumbnail per post with a cover (story asserts it)
20. [x] `help-hub-feedback-nav` — **Send feedback** in the Help hub header → `/help/support` (en + fi, `HelpView.test.tsx`)
21. [x] `upcoming-events-idle-note` — covered by `UpcomingEventsCarousel.test.tsx` fake-timer tests (50l)
22. [x] `radio-overlay-story-marquee` — `RadioPlayerWidget` story `LongTitleMarquee` (motion allowed) asserts `data-marquee="scrolling"`
23. [x] `channel-blocks-empty-cta-regression` — nothing fragile found; packing regression already covered (beta-launch-findings)

## E. E2E / Storybook / CI

24. [x] `e2e-upcoming-events-idle-advance` — vitest fake timers (50l), no flaky e2e
25. [x] `e2e-help-hub-feedback` — `use-cases-help-feedback-inbox` starts at `/help` and clicks the hub button
26. [x] `e2e-help-feedback-strict-mode` — inbox assertion took two matches (list + detail) at 1440 px; `.first()`
27. [ ] `storybook-play-census-ci` — still its own leaf
28. [x] `axe-help-routes` — `/help` and `/help/support` in `a11y-axe-public.spec.ts` (8 runs green locally)
29. [x] `view-catalog-help-article-row` — `/help/$slug` row; dropped from the uncatalogued list in `viewCatalog.test.ts`
30. [x] `ci-journeys-timings-drift-note` — already in `docs/agent/TESTING.md` (refresh when shards drift > 1 min); no new spec files this batch
31. [x] `storybook-admin-news-thumbnail` — `AdminNewsView` play asserts the cover image

## F. Hygiene folds

32. [x] `fold-next-50l` — 50l map folded into HISTORY, file deleted, INDEX row removed
33. [x] `fold-admin-support-mail-ops-only` — already ops-only (50k)
34. [x] `fold-seo-artist-deploy-leftover` — already post-deploy QA only (50k)
35. [ ] `fold-listings-news-opening-post` — waits on admin sign-in (live)
36. [ ] `fold-selects-rotation-live-only` — prod confirm only (live)
37. [x] `sync-perf-ux` — CDN / cover apply stay flagged, nothing new
38. [x] `sync-auth-refresh` — see 5
39. [x] `sync-android-leaf` — `android-apk-keystore-run.md` has the 50m state and the user step
40. [x] `release-doc` — `docs/agent/RELEASE.md` + `tahti-ops` README: no typed tag or version needed

## G. Ops DX (dry only)

41. [ ] `tahti-ops-vary-beta-avatars-help` — org script; deferred with C
42. [ ] `tahti-ops-news-seed-dry` — deferred with 13
43. [ ] `beta-content-cleanup-dry-extend` — no gap found in the dry list; needs a live run to see new test content
44. [x] `tahti-ops-release-prepare-tests` — `bumpVersion` / `resolveReleaseVersion` unit tests

## H. Release notes, version, map

45. [x] `whats-new-50m` — Help feedback button, Mark as DJ set series, Admin News thumbnails (0.0.551)
46. [x] `version-0.0.551`
47. [x] `index-next-50m-row`
48. [x] `history-next-50m`
49. [x] `mark-next-50l-carry` — every open 50l row is here
50. [x] `worktree-durable` — batch worktree in `.claude/worktrees/next-50m` (scratchpad was retired mid-run)

## Leftovers

- User: Android secrets (slice 1), then `ANDROID_RELEASES_ENABLED=true`.
- Org rows 41–42 (`tahti-ops` wraps) when useful; 13–17 marked shipped/covered above.
- i18n residual move (6–7), bundle remeasure (8), live-only folds (35–36).
- Session IP/country API unblocked on org `feat/session-ip-country` (player leaf partial until deploy).
