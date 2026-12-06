# Next 50o (2026-12-06)

**Status:** partial

"continue with the 50 slices". Every open Next 50 row left on INDEX is a live
check, an ops step or a product call, so this batch took the code-only work
that was left plus the user's mid-run Studio Tracks request. 21 slices
shipped in #2314; the rest of the pool needs a person, a server or a decision.

## Shipped (#2314)

1. `top-nav-keep-playing` — e2e regression; leaf folded
2. `processing-status-i18n` — leaf folded
3-7. Own-API raw fetches use `fetchWithAuth` (desktop bearer sessions): distribution, editor stream, public downloads, listen heartbeat, smart-link clicks; raw-fetch allowlist 42 → 37
8-11. Studio Tracks rows (user request): pill only for private/failed next to the upload date; processing only in the waveform bar; length under the genre pill; genre/length off the upload line, which joins the action row
12-16. Journeys: `/radio?tab=` → Listen; Discover/Library title-then-tabs; widget → calendar + Only my shows; Studio Tracks rows; Studio track private pill
17. `radio-cover.spec` duplicate "Add-ons" heading locator
18-19. Finnish for the remaining English Live / Offline / Genre / BPM / Pro editor strings
20. `studio-sounds-redesign` folded
21. next-30d map: DJ set series item marked shipped
22. Release-track waveforms backfilled on prod (240 rows incl. Minh Nguyen); [waveform-release-peaks-backfill.md](waveform-release-peaks-backfill.md) holds the API change left
23. Android signing secrets set, signed APK build verified; Android release is manual-only and attaches the APK to the release (first one on `player@1.47.464`)
24. Studio i18n split: 103 Studio-only `web` groups → `studio` (`web` 120.3 → 112.3 KB gzip)

## Checked, nothing to fix

- Layout crawler (390 / 768 / 1280, 70 pages each: page overflow, controls past the edge, one-word columns, h1 count) found nothing after the Listen + Radio merge.
- Remaining raw `fetch` sites are external, presigned or blob/beacon calls that must stay raw.

## Left (not code-only)

- Studio title-then-tabs: [studio-unified-header.md](studio-unified-header.md) — needs the call on Studio subpage titles.
- Live / ops rows already on INDEX (hearthis runs, listings opening post, Fans chat verify, world map, SEO curl, support mail, MinIO asserts, selects confirm).
